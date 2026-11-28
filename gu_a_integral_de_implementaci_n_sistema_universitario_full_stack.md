# Guía Integral de Implementación: Sistema de Gestión Universitaria

Este documento unifica las tres actividades prácticas en un **único proyecto cohesionado**. El objetivo es desarrollar una aplicación web Full-Stack (**React + Vite** en el frontend, **Java Spring Boot** en el backend y **PostgreSQL** como base de datos) que permita gestionar estudiantes, manejar estados complejos en la interfaz y asegurar el acceso mediante autenticación basada en sesiones y roles.

---

## Arquitectura General del Sistema

El sistema operará bajo una arquitectura cliente-servidor desacoplada:
* **Base de Datos:** PostgreSQL almacenará usuarios (con roles), estudiantes, cursos y calificaciones.
* **Backend (Spring Boot):** Expondrá una API REST segura mediante **Spring Security**, gestionando sesiones a través de cookies `HttpOnly` y aplicando control de acceso basado en roles (`ADMIN`, `DOCENTE`, `ESTUDIANTE`).
* **Frontend (React + Vite):** Consumirá la API mediante `fetch()` centralizado, administrará el estado global de autenticación y el estado local/complejo de los registros mediante `useState` y `useReducer`, protegiendo las vistas según el rol del usuario.

---

## Fase 1: Configuración del Backend y Seguridad (Spring Boot + PostgreSQL)
*Integra la Parte A de la Actividad 1 y los puntos de backend de la Actividad 3.*

### 1. Inicialización del Proyecto y Base de Datos
1. Crea un proyecto en **Spring Initializr** (Java 17+, Maven/Gradle) con las siguientes dependencias:
   * `Spring Web`
   * `Spring Data JPA`
   * `PostgreSQL Driver`
   * `Spring Security`
   * `Validation`
   * `Lombok` (opcional, para reducir código repetitivo)
2. Crea una base de datos en PostgreSQL llamada `sistema_universitario`.
3. Configura el archivo `src/main/resources/application.properties`:
   ```properties
   # Conexión a PostgreSQL
   spring.datasource.url=jdbc:postgresql://localhost:5432/sistema_universitario
   spring.datasource.username=tu_usuario
   spring.datasource.password=tu_contraseña
   spring.jpa.hibernate.ddl-auto=update
   spring.jpa.show-sql=true

   # Configuración de Cookies y Expiración de Sesión (Actividad 3)
   server.servlet.session.timeout=30m
   server.servlet.session.cookie.name=JSESSIONID
   server.servlet.session.cookie.http-only=true
   server.servlet.session.cookie.secure=false # Cambiar a true en producción con HTTPS
   server.servlet.session.cookie.same-site=lax
   ```

### 2. Modelado de Entidades y DTOs
1. **Entidades JPA (`model/`):**
   * `Usuario`: `id`, `username`, `password` (encriptada con BCrypt), `rol` (Enum: `ROLE_ADMIN`, `ROLE_DOCENTE`, `ROLE_ESTUDIANTE`).
   * `Estudiante`: `id`, `codigo`, `nombre`, `apellido`, `correo`, `carrera`. (Opcional: relación `@OneToOne` con `Usuario`).
   * `Curso` y `Calificacion`: Entidades básicas para dar soporte a los permisos de Docentes y Estudiantes.
2. **DTOs (`dto/`):**
   * Crea `EstudianteRequestDTO` (con validaciones como `@NotBlank`, `@Email`) y `EstudianteResponseDTO` para evitar exponer directamente las entidades de la base de datos.
   * Crea `LoginRequestDTO` (`username`, `password`) y `UserSessionDTO` (`username`, `rol`).

### 3. Capas Repository, Service y Controller
1. **Repositories (`repository/`):** Interfaces que extiendan de `JpaRepository` (`EstudianteRepository`, `UsuarioRepository`, etc.).
2. **Services (`service/`):**
   * Implementa la lógica de negocio para el CRUD de estudiantes, mapeando entre DTOs y Entidades.
   * Implementa `CustomUserDetailsService` (implementando `UserDetailsService` de Spring Security) para cargar usuarios desde PostgreSQL.
3. **Controllers (`controller/`):**
   * `AuthController` (`/api/auth`):
     * `POST /login`: Autentica credenciales mediante `AuthenticationManager`, crea la sesión HTTP (`SecurityContextHolder`) y devuelve `UserSessionDTO`.
     * `GET /me`: Devuelve los datos de la sesión activa actual (útil al recargar React).
     * `POST /logout`: Invalida la sesión actual y limpia la cookie.
   * `EstudianteController` (`/api/estudiantes`):
     * Endpoints CRUD: `GET /`, `POST /`, `PUT /{id}`, `DELETE /{id}`.

### 4. Configuración de Spring Security y CORS
Crea una clase `SecurityConfig`:
1. Configura **CORS** permitiendo el origen de Vite (`http://localhost:5173`) y habilitando `allowCredentials(true)` para permitir el envío y recepción de cookies de sesión.
2. Define las reglas de autorización por rutas y roles:
   * `/api/auth/login` -> `permitAll()`
   * `/api/estudiantes/**` -> `hasRole("ADMIN")` (para crear, editar, eliminar) y `hasAnyRole("ADMIN", "DOCENTE")` (para listar).
   * `/api/calificaciones/**` -> `POST/PUT` para `hasRole("DOCENTE")`, `GET` para `hasAnyRole("DOCENTE", "ESTUDIANTE")`.
3. Configura `PasswordEncoder` usando `BCryptPasswordEncoder`.
4. Crea un `CommandLineRunner` inicial para insertar en PostgreSQL al menos 3 usuarios de prueba (uno por cada rol) al arrancar la aplicación.

---

## Fase 2: Estructura del Frontend y Autenticación (React + Vite)
*Integra la Parte B de la Actividad 1 y las actividades de frontend de la Actividad 3.*

### 1. Inicialización y Estructura de Carpetas
1. Crea el proyecto con `npm create vite@latest frontend-universidad -- --template react`.
2. Organiza `src/` de la siguiente manera:
   ```text
   src/
   ├── services/       # Llamadas centralizadas con fetch()
   ├── context/        # Estado global de autenticación (AuthContext)
   ├── reducers/       # Lógica de useReducer para estudiantes
   ├── components/     # Componentes reutilizables (Formulario, Lista, Buscador, Contador, Navbar)
   ├── pages/          # Vistas principales (Login, DashboardAdmin, VistaDocente, VistaEstudiante, NoAutorizado)
   └── App.jsx         # Configuración de rutas protegidas
   ```

### 2. Capa de Servicios (`src/services/`)
Centraliza todas las peticiones HTTP usando `fetch()`. **Importante:** Incluye siempre `credentials: 'include'` para que el navegador envíe la cookie `JSESSIONID` al backend.
* `authService.js`: Funciones `login(credentials)`, `logout()`, `checkSession()`.
* `estudianteService.js`: Funciones `getEstudiantes()`, `createEstudiante(data)`, `updateEstudiante(id, data)`, `deleteEstudiante(id)`.

### 3. Manejo de Sesión y Protección de Rutas
1. **`AuthContext.jsx`:**
   * Almacena el estado del usuario autenticado (`user`, `loading`, `login`, `logout`).
   * Usa `useEffect` al cargar la app para llamar a `checkSession()` (`/api/auth/me`) y mantener la sesión viva si el usuario recarga la página.
2. **Pantalla de Login (`Login.jsx`):**
   * Formulario controlado con `useState` para usuario y contraseña. Muestra alertas si las credenciales son incorrectas.
3. **Componente `ProtectedRoute.jsx`:**
   * Verifica si existe un usuario logueado; si no, redirige a `/login`.
   * Recibe una prop `allowedRoles` (ej. `['ROLE_ADMIN']`). Si el rol del usuario no coincide, redirige a una pantalla de `/no-autorizado` (Error 403).

---

## Fase 3: Gestión Dinámica de Estudiantes (Manejo de Estado)
*Integra todos los requerimientos y actividades de la Actividad 2 dentro del módulo del Administrador.*

### 1. Estado Complejo con `useReducer` (`src/reducers/estudianteReducer.js`)
Implementa un reducer para administrar la lista de estudiantes y los estados de red:
* **Estado inicial:** `{ estudiantes: [], loading: false, error: null, estudianteEditando: null }`
* **Acciones (`dispatch`):**
  * `FETCH_START`: Activa `loading: true` y limpia errores.
  * `FETCH_SUCCESS`: Guarda los estudiantes recibidos de Spring Boot y desactiva `loading`.
  * `FETCH_ERROR`: Guarda el mensaje de error y desactiva `loading`.
  * `ADD_ESTUDIANTE`: Agrega el nuevo estudiante creado al arreglo.
  * `UPDATE_ESTUDIANTE`: Actualiza los datos del estudiante modificado en el arreglo.
  * `DELETE_ESTUDIANTE`: Filtra y remueve el estudiante eliminado del arreglo.
  * `SET_EDITANDO`: Establece qué estudiante se va a editar en el formulario.

### 2. Construcción de Componentes y Flujo de Props
En la vista principal del Administrador (`DashboardAdmin.jsx`), conecta `useReducer` con `estudianteService` y distribuye datos y funciones mediante **props** a los siguientes componentes:

| Componente | Responsabilidad e Implementación |
| :--- | :--- |
| **`BuscadorEstudiantes.jsx`** | Input controlado mediante `useState` en el padre (`busqueda`). Filtra dinámicamente la lista de estudiantes por nombre o código en tiempo real antes de pasarla a la lista. |
| **`ContadorEstudiantes.jsx`** | Recibe por props la lista filtrada y total para mostrar cuántos estudiantes están registrados y cuántos coinciden con la búsqueda. |
| **`FormularioEstudiante.jsx`** | Maneja sus campos mediante `useState`. Si recibe `estudianteEditando` por props, rellena los campos para actualizar (`PUT`); de lo contrario, registra uno nuevo (`POST`). Muestra mensajes de éxito/error. |
| **`ListaEstudiantes.jsx`** | Renderiza la tabla o tarjetas de estudiantes. Incluye botones de **Editar** (ejecuta `SET_EDITANDO`) y **Eliminar** (llama al servicio `DELETE` y despacha `DELETE_ESTUDIANTE`). Muestra un *spinner* si `loading` es `true` o una alerta si `error` existe. |

---

## Fase 4: Plan de Pruebas y Verificación Integral
*Integra la Parte C de la Actividad 1 y el punto 8 de la Actividad 3.*

1. **Pruebas de API en Postman:**
   * Probar `POST /api/auth/login` con credenciales válidas y verificar en la pestaña *Cookies* de Postman la recepción de `JSESSIONID`.
   * Probar `GET /api/estudiantes` sin cookie (debe retornar `401 Unauthorized` o `403 Forbidden`) y con cookie de `ADMIN` (debe retornar `200 OK`).
2. **Pruebas Funcionales End-to-End en React:**
   * Iniciar sesión como **Administrador**, registrar 3 estudiantes, buscar uno por nombre, editar su carrera y eliminar uno. Verificar que el contador se actualice automáticamente.
   * Comprobar directamente en **PostgreSQL** (`SELECT * FROM estudiantes;`) que los cambios persistieron correctamente.
3. **Pruebas de Seguridad y Roles:**
   * Iniciar sesión como **Estudiante** e intentar navegar manualmente a la URL del panel de administrador (`/admin/estudiantes`). Verificar que el sistema bloquee el acceso.
   * Probar el cierre de sesión (`Logout`) y verificar que al presionar "Atrás" en el navegador ya no se pueda operar sin volver a autenticarse.
   * Documentar cualquier error encontrado durante el desarrollo (ej. bloqueos de CORS, problemas de serialización JSON o envío de cookies) junto con su solución aplicada.

---

## Fase 5: Cuestionario Consolidado de Evaluación

A continuación se agrupan las preguntas teóricas de las tres actividades, organizadas por bloque temático para su resolución en el informe final:

### Bloque I: Arquitectura Web e Integración API REST
1. ¿Qué función cumple `fetch()` en la integración frontend-backend?
2. ¿Cuál es la diferencia entre una solicitud `GET` y una `POST`?
3. ¿Qué función cumple `JSON.stringify()`?
4. ¿Por qué React no debe conectarse directamente a la base de datos?
5. ¿Qué es CORS y por qué es necesario configurarlo?
6. ¿Qué ventajas ofrece centralizar las llamadas a las API en una carpeta `services`?

### Bloque II: Manejo de Estado en React
7. ¿Qué es el estado en una aplicación frontend y cuál es su importancia?
8. ¿Qué diferencias existen entre `props` y `state` en React?
9. ¿Para qué se utiliza el Hook `useState`?
10. ¿Qué significa elevar el estado (*Lifting State Up*)?
11. ¿Cuál es la diferencia entre Context API y Redux Toolkit?
12. ¿En qué situaciones resulta conveniente utilizar `useReducer`?
13. ¿Qué diferencia existe entre el estado de cliente y el estado de servidor?

### Bloque III: Autenticación, Sesiones y Seguridad
14. ¿Por qué HTTP es considerado un protocolo sin estado?
15. ¿Qué diferencia existe entre una cookie y una sesión administrada por el servidor?
16. ¿Cuáles son las diferencias entre `localStorage` y `sessionStorage`?
17. ¿Qué es JWT y cuál es su utilidad en una API REST?
18. ¿Cuál es la diferencia entre OAuth 2.0 y OpenID Connect?
19. ¿Qué es un ataque de secuestro de sesión (*Session Hijacking*)?
20. ¿Por qué es importante invalidar una sesión cuando el usuario cierra sesión?