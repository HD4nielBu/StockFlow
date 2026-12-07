-- Guía 13 (cámara y fotos): cada producto puede tener UNA foto.
-- Solo se guarda el NOMBRE del archivo (<UUID>.jpg|.png); los bytes viven en la carpeta
-- stockflow.files.dir del servidor (archivos-dev en laboratorio). NULL = sin foto.
SET search_path TO stockflow, public;

ALTER TABLE producto ADD COLUMN foto_archivo VARCHAR(60) NULL;

COMMENT ON COLUMN producto.foto_archivo IS 'Nombre del archivo de la foto en el almacén del servidor; NULL si no tiene';
