import * as SQLite from 'expo-sqlite';
import { cambiosEnServidor } from '../domain/inventarioRules';
import { categoriasApi, type CategoriaDto } from '../infra/http/categoriasApi';

/** Cambio editado sin conexión. base = la categoría tal como estaba al descargarla (para detectar conflictos). */
export type Pendiente = {
  categoriaId: number;
  valor: Omit<CategoriaDto, 'id'>;
  base: Omit<CategoriaDto, 'id'>;
  estado: 'PENDIENTE' | 'CONFLICTO';
  detalle: string | null;
};

type FilaCategoria = { id: number; codigo: string; nombre: string; descripcion: string | null; activo: number };
type FilaPendiente = {
  categoria_id: number; codigo: string; nombre: string; descripcion: string | null; activo: number;
  base_codigo: string; base_nombre: string; base_descripcion: string | null; base_activo: number;
  estado: 'PENDIENTE' | 'CONFLICTO'; detalle: string | null;
};

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

/** Abre la base y crea las tablas una sola vez. execAsync solo con SQL CONSTANTE: los valores van por parámetros (?). */
function database(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('stockflow_offline.db');
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS cached_categorias (
          id INTEGER PRIMARY KEY, codigo TEXT NOT NULL, nombre TEXT NOT NULL,
          descripcion TEXT, activo INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS pending_updates (
          categoria_id INTEGER PRIMARY KEY,
          codigo TEXT NOT NULL, nombre TEXT NOT NULL, descripcion TEXT, activo INTEGER NOT NULL,
          base_codigo TEXT NOT NULL, base_nombre TEXT NOT NULL, base_descripcion TEXT, base_activo INTEGER NOT NULL,
          estado TEXT NOT NULL DEFAULT 'PENDIENTE', detalle TEXT
        );
        PRAGMA user_version = 1;
      `);
      return db;
    })().catch((e) => {
      dbPromise = null; // permitir reintentar
      throw e;
    });
  }
  return dbPromise;
}

const aCategoria = (f: FilaCategoria): CategoriaDto => ({ ...f, activo: f.activo === 1 });
const aPendiente = (f: FilaPendiente): Pendiente => ({
  categoriaId: f.categoria_id,
  valor: { codigo: f.codigo, nombre: f.nombre, descripcion: f.descripcion, activo: f.activo === 1 },
  base: { codigo: f.base_codigo, nombre: f.base_nombre, descripcion: f.base_descripcion, activo: f.base_activo === 1 },
  estado: f.estado,
  detalle: f.detalle,
});

async function guardarEnCache(db: SQLite.SQLiteDatabase, c: CategoriaDto) {
  await db.runAsync(
    'INSERT OR REPLACE INTO cached_categorias (id, codigo, nombre, descripcion, activo) VALUES (?, ?, ?, ?, ?)',
    c.id, c.codigo, c.nombre, c.descripcion, c.activo ? 1 : 0,
  );
}

export async function listarCache(): Promise<CategoriaDto[]> {
  const db = await database();
  return (await db.getAllAsync<FilaCategoria>('SELECT * FROM cached_categorias ORDER BY nombre')).map(aCategoria);
}

export async function listarPendientes(): Promise<Pendiente[]> {
  const db = await database();
  return (await db.getAllAsync<FilaPendiente>('SELECT * FROM pending_updates ORDER BY categoria_id')).map(aPendiente);
}

export async function contarPendientes(): Promise<number> {
  const db = await database();
  return (await db.getFirstAsync<{ total: number }>('SELECT COUNT(*) AS total FROM pending_updates'))?.total ?? 0;
}

/** Reemplaza la copia local por lo que hay HOY en PostgreSQL. La cola no se toca. */
export async function descargarCategorias(): Promise<number> {
  const remotas = await categoriasApi.listar(); // si no hay red, falla aquí y el caché anterior queda intacto
  const db = await database();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM cached_categorias');
    for (const c of remotas) await guardarEnCache(db, c);
  });
  return remotas.length;
}

/**
 * Guarda la edición en la cola: PostgreSQL NO cambia todavía.
 * Si ya había un pendiente de esa categoría se reemplaza su valor pero se conserva su base original.
 */
export async function dejarPendiente(base: CategoriaDto, valor: Omit<CategoriaDto, 'id'>): Promise<void> {
  const db = await database();
  await db.runAsync(
    `INSERT INTO pending_updates (categoria_id, codigo, nombre, descripcion, activo,
       base_codigo, base_nombre, base_descripcion, base_activo, estado, detalle)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDIENTE', NULL)
     ON CONFLICT (categoria_id) DO UPDATE SET codigo = excluded.codigo, nombre = excluded.nombre,
       descripcion = excluded.descripcion, activo = excluded.activo`,
    base.id, valor.codigo, valor.nombre, valor.descripcion, valor.activo ? 1 : 0,
    base.codigo, base.nombre, base.descripcion, base.activo ? 1 : 0,
  );
}

export async function descartarPendiente(categoriaId: number): Promise<void> {
  const db = await database();
  await db.runAsync('DELETE FROM pending_updates WHERE categoria_id = ?', categoriaId);
}

/**
 * Envía la cola, uno por uno. Antes de cada PUT compara el servidor con la base:
 * si otra sesión cambió la categoría, NO envía y la marca CONFLICTO (decide la persona).
 * Cualquier error (sin red, 404, 409…) deja el pendiente en la cola.
 * forzarId: «Enviar de todos modos» para un conflicto ya revisado.
 */
export async function sincronizarPendientes(forzarId?: number): Promise<{ enviados: number; conflictos: number; fallidos: string[] }> {
  const db = await database();
  const resultado = { enviados: 0, conflictos: 0, fallidos: [] as string[] };
  for (const p of await listarPendientes()) {
    const forzar = p.categoriaId === forzarId;
    if (forzarId !== undefined && !forzar) continue;
    if (p.estado === 'CONFLICTO' && !forzar) { resultado.conflictos++; continue; }
    try {
      if (!forzar) {
        // shortcut: entre este GET y el PUT otra sesión aún podría escribir (ventana de milisegundos);
        // el bloqueo real exige @Version en el backend (opción C de la Guía 12).
        const cambios = cambiosEnServidor(p.base, await categoriasApi.obtener(p.categoriaId));
        if (cambios.length > 0) {
          await db.runAsync("UPDATE pending_updates SET estado = 'CONFLICTO', detalle = ? WHERE categoria_id = ?",
            `Otra sesión la cambió: ${cambios.join(', ')}`, p.categoriaId);
          resultado.conflictos++;
          continue;
        }
      }
      const guardada = await categoriasApi.editar(p.categoriaId, p.valor);
      await db.withTransactionAsync(async () => {
        await db.runAsync('DELETE FROM pending_updates WHERE categoria_id = ?', p.categoriaId);
        await guardarEnCache(db, guardada);
      });
      resultado.enviados++;
    } catch (e) {
      const mensaje = e instanceof Error ? e.message : String(e);
      // El pendiente NO se borra: un 409 o la falta de red se resuelven después.
      await db.runAsync('UPDATE pending_updates SET detalle = ? WHERE categoria_id = ?', mensaje, p.categoriaId);
      resultado.fallidos.push(`${p.valor.codigo}: ${mensaje}`);
    }
  }
  return resultado;
}
