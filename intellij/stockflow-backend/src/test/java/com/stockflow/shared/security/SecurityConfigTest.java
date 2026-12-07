package com.stockflow.shared.security;

import com.stockflow.shared.application.ProjectInfoService;
import com.stockflow.shared.web.HealthController;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Con la seguridad ACTIVADA: health es público, lo demás exige Bearer (401) y modificar catálogos exige ADMINISTRADOR (403). */
@WebMvcTest(HealthController.class)
@Import(SecurityConfig.class)
@TestPropertySource(properties = "stockflow.security.auth-required=true")
class SecurityConfigTest {

    @Autowired
    MockMvc mvc;

    @MockitoBean
    ProjectInfoService projectInfoService;

    @Test
    void healthSiguePublico() throws Exception {
        when(projectInfoService.projectName()).thenReturn("StockFlow");
        when(projectInfoService.backendStage()).thenReturn("PRUEBA");
        mvc.perform(get("/api/health")).andExpect(status().isOk());
    }

    @Test
    void sinTokenResponde401ConFormatoDeError() throws Exception {
        mvc.perform(get("/api/categorias"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.path").value("/api/categorias"))
                .andExpect(jsonPath("$.message", containsString("Falta el token")));
    }

    @Test
    void tokenFalsoResponde401() throws Exception {
        mvc.perform(get("/api/categorias").header("Authorization", "Bearer no.es.un-jwt"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message", containsString("Token inválido o vencido")));
    }

    @Test
    void solicitanteNoPuedeBorrarCategoria403() throws Exception {
        mvc.perform(delete("/api/categorias/1").with(jwt().authorities(new SimpleGrantedAuthority("ROLE_SOLICITANTE"))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.message", containsString("solo ADMINISTRADOR")));
    }

    @Test
    void solicitanteSiPuedeConsultar() throws Exception {
        // Pasa la seguridad (ni 401 ni 403); este test solo carga HealthController, por eso el GET termina en 404
        mvc.perform(get("/api/categorias").with(jwt().authorities(new SimpleGrantedAuthority("ROLE_SOLICITANTE"))))
                .andExpect(status().isNotFound());
    }
}
