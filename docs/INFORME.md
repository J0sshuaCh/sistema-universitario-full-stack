# Sistema de Gestión Universitaria

## Informe de Integración Frontend y Backend

**Grupo 04**

| Integrante |
| --- |
| Chavez Cerna, Joshua Nicolas |
| **Guevara Chávez, Luis Rodrigo** (coordinador) |
| Montes Ramos, Carol |
| Toro Vargas, Karlo Andrés |
| Núñez Cardenas, Ivan Joaquin |

**Docente:** Candela Arce, David Felix  
**Asignatura:** Taller de construcción de software web  
**Lima — 2026**

---

| Dato | Detalle |
| --- | --- |
| Proyecto | Sistema de gestión universitaria (estudiantes, calificaciones y roles) |
| Frontend | React 19 + Vite 8 + React Router 7 |
| Backend | Java 21 + Spring Boot 4.0.10 + Spring Security 7 + Spring Data JPA |
| Base de datos | PostgreSQL 18 (`sistema_universitario`) |
| Autenticación | Sesiones HTTP con cookie `JSESSIONID` (HttpOnly, SameSite=Lax) |
| Fecha | Noviembre de 2026 |

---

## 1. Resumen ejecutivo

Se desarrolló una aplicación web full stack que integra las tres actividades prácticas en un solo sistema. El backend expone una API REST protegida con Spring Security, administra sesiones en servidor y aplica autorización por roles (`ADMIN`, `DOCENTE`, `ESTUDIANTE`). El frontend consume la API mediante un cliente `fetch()` centralizado que envía la cookie de sesión con `credentials: 'include'`, restaura la sesión al recargar la página y protege las rutas según el rol.

El módulo principal del administrador implementa un CRUD completo de estudiantes con `useReducer`, búsqueda en tiempo real, contadores derivados y formularios validados en cliente y servidor. Los paneles de docente y estudiante demuestran el control de acceso: el docente registra calificaciones y el estudiante solo puede consultar su propio expediente.

La aplicación fue ejecutada y verificada de extremo a extremo contra PostgreSQL. Se probaron respuestas `200`, `201`, `400`, `401`, `403`, `404` y `409`, la cookie de sesión, CORS con credenciales, la persistencia de datos y el bloqueo de rutas por rol.

---

## 2. Arquitectura

```mermaid
flowchart LR
  subgraph Cliente["Navegador · React + Vite :5173"]
    UI["Páginas y componentes"]
    CTX["AuthContext"]
    RED["estudianteReducer"]
    SRV["services/ fetch<br/>credentials: include"]
  end

  subgraph Servidor["Spring Boot :8081"]
    SEC["Spring Security<br/>CORS · sesión · roles"]
    CTRL["Controllers REST"]
    SVC["Services + DTOs"]
    JPA["Spring Data JPA"]
  end

  DB[("PostgreSQL<br/>sistema_universitario")]

  UI --> CTX
  UI --> RED
  UI --> SRV
  SRV -- "JSON + cookie JSESSIONID" --> SEC
  SEC --> CTRL
  CTRL --> SVC
  SVC --> JPA
  JPA --> DB
```

**Flujo de una petición autenticada**

1. El usuario envía credenciales a `POST /api/auth/login`.
2. Spring Security valida el hash BCrypt y guarda el `SecurityContext` en la `HttpSession`.
3. El servidor responde con `Set-Cookie: JSESSIONID=...; HttpOnly; SameSite=Lax`.
4. Cada llamada del frontend incluye `credentials: 'include'`; el navegador adjunta la cookie.
5. `SecurityFilterChain` valida la sesión y el rol antes de llegar al controlador.
6. El controlador devuelve DTOs JSON; React actualiza su estado y vuelve a renderizar.

---

## 3. Fase 1 · Backend y seguridad

### 3.1 Dependencias

- `spring-boot-starter-webmvc`
- `spring-boot-starter-data-jpa`
- `spring-boot-starter-security`
- `spring-boot-starter-validation`
- `postgresql`
- `lombok`

### 3.2 Configuración relevante

`backend/src/main/resources/application.properties`:

```properties
spring.datasource.url=${DB_URL:jdbc:postgresql://localhost:5432/sistema_universitario}
spring.datasource.username=${DB_USERNAME:postgres}
spring.datasource.password=${DB_PASSWORD:...}
spring.jpa.hibernate.ddl-auto=update

server.port=8081
server.servlet.session.timeout=30m
server.servlet.session.cookie.name=JSESSIONID
server.servlet.session.cookie.http-only=true
server.servlet.session.cookie.secure=false
server.servlet.session.cookie.same-site=lax
```

> El puerto se cambió a **8081** porque el puerto 8080 estaba ocupado por otra aplicación del equipo (NVIDIA Broadcast). El cambio se refleja en el frontend y en la colección de Postman.

### 3.3 Modelo de datos

| Entidad | Campos principales | Relaciones |
| --- | --- | --- |
| `Usuario` | `id`, `username` único, `password` BCrypt, `nombre`, `rol`, `activo` | — |
| `Estudiante` | `id`, `codigo` único, `nombre`, `apellido`, `correo` único, `carrera` | `@OneToOne` opcional con `Usuario` |
| `Curso` | `id`, `codigo` único, `nombre`, `creditos`, `docente` | — |
| `Calificacion` | `id`, `nota` (0–20), `tipoEvaluacion`, `observacion`, `fechaRegistro` | `@ManyToOne` con `Estudiante` y `Curso` |

Los DTO (`EstudianteRequestDTO`, `EstudianteResponseDTO`, `LoginRequestDTO`, `UserSessionDTO`, `CalificacionRequestDTO`, `CalificacionResponseDTO`) evitan exponer entidades y contraseñas. Las validaciones usan `@NotBlank`, `@Email`, `@Size`, `@NotNull`, `@DecimalMin` y `@DecimalMax`.

### 3.4 Endpoints implementados

| Método | Ruta | Rol permitido |
| --- | --- | --- |
| POST | `/api/auth/login` | Público |
| GET | `/api/auth/me` | Autenticado |
| POST | `/api/auth/logout` | Público |
| GET | `/api/estudiantes` | ADMIN, DOCENTE |
| GET | `/api/estudiantes/{id}` | ADMIN, DOCENTE |
| GET | `/api/estudiantes/mi-perfil` | ESTUDIANTE |
| POST | `/api/estudiantes` | ADMIN |
| PUT | `/api/estudiantes/{id}` | ADMIN |
| DELETE | `/api/estudiantes/{id}` | ADMIN |
| GET | `/api/cursos` | ADMIN, DOCENTE, ESTUDIANTE |
| GET | `/api/calificaciones` | ADMIN/DOCENTE (todas), ESTUDIANTE (propias) |
| POST | `/api/calificaciones` | DOCENTE |
| PUT | `/api/calificaciones/{id}` | DOCENTE |
| DELETE | `/api/calificaciones/{id}` | DOCENTE |

### 3.5 Decisiones de seguridad

1. **BCrypt** para contraseñas; nunca se devuelven en las respuestas.
2. **Sesión en servidor**: el login crea el `SecurityContext`, lo guarda en la `HttpSession` y renueva el identificador con `changeSessionId()` para mitigar *session fixation*.
3. **Logout real**: `POST /api/auth/logout` invalida la sesión, limpia el contexto y expira la cookie `JSESSIONID` con `Max-Age=0`; aunque el navegador conserve una copia, ya no autentica.
4. **401/403 en JSON**: se configuraron `AuthenticationEntryPoint` y `AccessDeniedHandler` para que la API no redirija a formularios HTML.
5. **CORS**: origen exacto `http://localhost:5173`, `allowCredentials(true)`, cabeceras y métodos explícitos.
6. **CSRF deshabilitado** por tratarse de una práctica con frontend en otro origen. Se documenta que en producción debe habilitarse `CookieCsrfTokenRepository` y enviar `X-XSRF-TOKEN`.
7. **Propiedad de los datos**: un estudiante solo recibe sus calificaciones; el filtro se aplica en el servicio usando el `username` autenticado.

### 3.6 Datos iniciales

`DataInitializer` carga datos solo si la tabla `usuarios` está vacía:

| Rol | Usuario | Contraseña |
| --- | --- | --- |
| Administrador | `admin` | `admin123` |
| Docente | `docente` | `docente123` |
| Estudiante | `estudiante` | `estudiante123` |

Además inserta 5 estudiantes, 3 cursos y 5 calificaciones de ejemplo. El usuario `estudiante` está vinculado al expediente `20240001` (Lucía Fernández).

---

## 4. Fase 2 · Frontend y autenticación

### 4.1 Estructura

```text
src/
├── services/
│   ├── api.js                 # fetch + credentials + manejo de errores
│   ├── authService.js
│   ├── estudianteService.js
│   ├── cursoService.js
│   └── calificacionService.js
├── context/AuthContext.jsx    # user, loading, login, logout
├── reducers/estudianteReducer.js
├── components/
│   ├── AppLayout.jsx          # sidebar, topbar, drawer móvil
│   ├── ProtectedRoute.jsx
│   ├── FormularioEstudiante.jsx
│   ├── ListaEstudiantes.jsx
│   ├── BuscadorEstudiantes.jsx
│   ├── ContadorEstudiantes.jsx
│   ├── ConfirmDialog.jsx
│   └── Toast.jsx
├── pages/
│   ├── Login.jsx
│   ├── DashboardAdmin.jsx
│   ├── VistaDocente.jsx
│   ├── VistaEstudiante.jsx
│   ├── NoAutorizado.jsx
│   └── NotFound.jsx
└── App.jsx
```

### 4.2 Cliente HTTP centralizado

```js
const response = await fetch(`${API_URL}${path}`, {
  method,
  credentials: 'include',
  headers: { 'Content-Type': 'application/json' },
  body: body !== undefined ? JSON.stringify(body) : undefined,
});
```

`api.js` normaliza los errores del backend (`status`, `message`, `errores`), y si recibe un `401` fuera del login emite el evento `auth:unauthorized`. `AuthContext` escucha ese evento y limpia la sesión local, por lo que una sesión expirada redirige al login sin recargar.

### 4.3 Restauración de sesión

Al montar la aplicación, `AuthContext` ejecuta `checkSession()` contra `GET /api/auth/me`. Si el backend responde `401`, el usuario queda como `null`; si responde `200`, se restaura el usuario y el rol. Esto permite recargar la página sin perder la sesión, algo que se verificó en el navegador.

### 4.4 Rutas protegidas

| Ruta | Componente | Roles |
| --- | --- | --- |
| `/login` | `Login` | Público |
| `/admin/estudiantes` | `DashboardAdmin` | ADMIN |
| `/docente` | `VistaDocente` | DOCENTE |
| `/estudiante` | `VistaEstudiante` | ESTUDIANTE |
| `/no-autorizado` | `NoAutorizado` | Autenticado |
| `*` | `NotFound` | Público |

`ProtectedRoute` evalúa `loading`, ausencia de usuario y `allowedRoles`. Si el rol no coincide, redirige a `/no-autorizado` (error 403). La misma regla existe en Spring Security, por lo que no basta con manipular la URL.

---

## 5. Fase 3 · Estado complejo con `useReducer`

### 5.1 Estado y acciones

Estado inicial:

```js
{ estudiantes: [], loading: false, error: null, estudianteEditando: null }
```

| Acción | Efecto |
| --- | --- |
| `FETCH_START` | `loading: true`, limpia `error` |
| `FETCH_SUCCESS` | Guarda los estudiantes y desactiva `loading` |
| `FETCH_ERROR` | Guarda el mensaje y desactiva `loading` |
| `ADD_ESTUDIANTE` | Agrega el nuevo registro y ordena por apellido |
| `UPDATE_ESTUDIANTE` | Reemplaza el registro por su versión actualizada |
| `DELETE_ESTUDIANTE` | Filtra el registro eliminado |
| `SET_EDITANDO` | Selecciona el estudiante que se editará |
| `CLEAR_EDITANDO` | Cancela la edición |

### 5.2 Componentes y flujo de props

| Componente | Responsabilidad |
| --- | --- |
| `BuscadorEstudiantes` | Input controlado por `busqueda` en el padre; filtra por nombre, apellido, código o correo |
| `ContadorEstudiantes` | Recibe la lista filtrada y el total; muestra registros, coincidencias y carreras |
| `FormularioEstudiante` | `useState` para los campos; alterna entre `POST` y `PUT`; validación y mensajes |
| `ListaEstudiantes` | Tabla en escritorio y tarjetas en móvil; editar, eliminar, skeleton y estado vacío |

El padre `DashboardAdmin` conserva el estado, dispara las acciones y pasa datos y callbacks por props. El formulario se rellena cuando `estudianteEditando` cambia; al guardar, el reducer actualiza la lista sin recargar la página.

### 5.3 Comportamientos verificados

- Contador total: `5 → 8` al registrar tres estudiantes y `8 → 7` al eliminar uno.
- Contador de coincidencias: `1 de 8` al buscar “Bruno” (también se comprobó `1 de 6` con “Vargas”).
- La tabla se actualiza al editar la carrera, sin `refetch`.
- El formulario muestra errores por campo y mensajes de éxito.
- El diálogo de eliminación pide confirmación y el toast informa el resultado.
- En móvil (390 px) la tabla se convierte en tarjetas y no hay desbordamiento horizontal.

---

## 6. Fase 4 · Pruebas y verificación

### 6.1 Entorno de pruebas

- Windows 11, Java 21, Node 24, PostgreSQL 18.
- Backend: `http://localhost:8081`, perfil por defecto.
- Frontend: `http://localhost:5173`.
- Herramientas: `curl`, Newman (runner oficial de Postman), pgAdmin/psql y Playwright para el recorrido E2E.

### 6.2 Pruebas de API

| # | Caso | Resultado esperado | Resultado obtenido |
| --- | --- | --- | --- |
| 1 | `POST /api/auth/login` con `admin/admin123` | 200 + `Set-Cookie JSESSIONID` | ✅ 200, cookie HttpOnly/SameSite=Lax |
| 2 | Login con contraseña incorrecta | 401 | ✅ 401 |
| 3 | `GET /api/estudiantes` sin cookie | 401/403 | ✅ 401 JSON |
| 4 | `GET /api/estudiantes` con cookie ADMIN | 200 + lista | ✅ 200, 5 estudiantes |
| 5 | Crear estudiante válido | 201 | ✅ 201, JSON con `id` |
| 6 | Crear con campos vacíos / correo inválido | 400 + detalle | ✅ 400 con mapa `errores` |
| 7 | Crear con código duplicado | 409 | ✅ 409 |
| 8 | Actualizar estudiante | 200 + datos nuevos | ✅ 200, verificado en PostgreSQL |
| 9 | Eliminar estudiante | 200 | ✅ 200, total volvió a 5 |
| 10 | Docente lista estudiantes | 200 | ✅ 200 |
| 11 | Docente registra calificación | 201 | ✅ 201 |
| 12 | Docente actualiza calificación | 200 | ✅ 200 |
| 13 | Estudiante intenta listar estudiantes | 403 | ✅ 403 |
| 14 | Estudiante consulta calificaciones | Solo las propias | ✅ 2 registros de Lucía |
| 15 | Estudiante consulta `mi-perfil` | 200 | ✅ 200 |
| 16 | Estudiante intenta registrar nota | 403 | ✅ 403 |
| 17 | Logout, cookie expirada y reutilización | 401 | ✅ 200 + `Set-Cookie: Max-Age=0`; `/me` → 401 |
| 18 | Preflight CORS desde `:5173` | 200 + cabeceras | ✅ `Allow-Origin`, `Allow-Credentials: true` |

**Colección Postman:** se ejecutó con **Newman** (runner oficial de Postman): **16 peticiones, 13 aserciones y 0 fallos**. El logout se dejó al final de la colección para no invalidar la sesión antes de las pruebas de estudiantes; además, una petición final verifica que `/auth/me` responda `401` después del cierre de sesión y que la cookie se expire con `Max-Age=0`.

### 6.3 Pruebas funcionales E2E

| # | Caso | Resultado |
| --- | --- | --- |
| 1 | Login como administrador | Redirige a `/admin/estudiantes` |
| 2 | Registrar 3 estudiantes: Ana Lucía Mendoza Ríos (`20240701`), Bruno Salas Paredes (`20240702`) y Carla Rojas Díaz (`20240703`) | Total 8; tres altas exitosas y mensajes de confirmación |
| 3 | Buscar “Bruno” | “1 de 8 estudiantes”; solo una fila |
| 4 | Editar la carrera de Bruno a “Ciencias de la Computación” | Fila actualizada y toast de éxito |
| 5 | Eliminar a Ana Lucía | Confirmación, toast y total 7 |
| 6 | Verificar en PostgreSQL | 7 estudiantes y la carrera de Bruno actualizada |
| 7 | Limpieza de los 2 registros restantes | Total 5; se restauran los datos demo |
| 8 | Recargar el panel | La sesión se mantiene (`/api/auth/me` → 200) |
| 9 | Login como docente | Ve cursos, estudiantes y calificaciones; registra una nota |
| 10 | Login como estudiante | Ve su perfil, 2 calificaciones y promedio 16.3 |
| 11 | Estudiante navega a `/admin/estudiantes` | Redirige a `/no-autorizado` (403) |
| 12 | Logout y botón “Atrás” | Vuelve a `/login`; no se puede operar sin autenticarse |
| 13 | Vista móvil 390 px | Tarjetas, formulario apilado y sin scroll horizontal |

### 6.4 Evidencias

**Login de escritorio**

![Login](screenshots/01b-login-desktop.png)

**Panel del administrador**

![Dashboard](screenshots/02-dashboard-admin.png)

**Alta de estudiante**

![Crear](screenshots/03-admin-crear.png)

**Búsqueda en tiempo real**

![Buscar](screenshots/04-admin-buscar.png)

**Edición con formulario precargado**

![Editar](screenshots/05a-admin-editando.png)

**Confirmación de eliminación**

![Confirmar](screenshots/06-confirmar-eliminar.png)

**Estado posterior a la eliminación**

![Eliminado](screenshots/07-admin-eliminado.png)

**Prueba integral con tres estudiantes**

![Tres estudiantes](screenshots/13-e2e-tres-estudiantes.png)

**Búsqueda de uno de los tres registros**

![Buscar Bruno](screenshots/14-e2e-buscar.png)

**Panel docente**

![Docente](screenshots/08-docente.png)

**Expediente del estudiante**

![Estudiante](screenshots/09-estudiante.png)

**Bloqueo por rol (403)**

![403](screenshots/10-no-autorizado.png)

**Vista móvil**

![Login móvil](screenshots/11-login-mobile.png)

![Panel móvil](screenshots/12-admin-mobile.png)

### 6.5 Verificación en PostgreSQL

```sql
SELECT id, codigo, nombre, apellido, carrera FROM estudiantes ORDER BY id;
```

```text
 id | codigo   | nombre   | apellido  | carrera
----+----------+----------+-----------+-----------------------------
  1 | 20240001 | Lucía    | Fernández | Ingeniería de Sistemas
  2 | 20240002 | Mateo    | Quispe    | Ingeniería de Sistemas
  3 | 20240003 | Valentina | Rojas     | Ingeniería Industrial
  4 | 20240004 | Diego    | Huamán    | Ciencias de la Computación
  5 | 20240005 | Camila   | Salazar   | Ingeniería de Software
```

```sql
SELECT username, rol, left(password, 7) AS hash_inicio FROM usuarios;
```

```text
 username  |       rol       | hash_inicio
-----------+-----------------+-------------
 admin     | ROLE_ADMIN      | $2a$10$
 docente   | ROLE_DOCENTE    | $2a$10$
 estudiante| ROLE_ESTUDIANTE | $2a$10$
```

### 6.6 Incidencias y soluciones

| Incidencia | Causa | Solución aplicada |
| --- | --- | --- |
| El backend no arrancaba: “Port 8080 was already in use” | NVIDIA Broadcast ocupaba el 8080 | Se configuró `server.port=8081`, `VITE_API_URL` y la colección Postman |
| El navegador bloqueaba las peticiones por CORS | Faltaban cabeceras y credenciales | `CorsConfigurationSource` con origen exacto y `allowCredentials(true)`; `OPTIONS` permitido |
| La cookie no se enviaba | `fetch` sin credenciales y CORS sin credenciales | `credentials: 'include'` + `allowCredentials` + origen explícito |
| La sesión no se restauraba al recargar | El contexto no se guardaba en la sesión | Se guarda `SPRING_SECURITY_CONTEXT` en `HttpSession` y se usa `/auth/me` |
| La API devolvía HTML en 401/403 | Manejo por defecto de Spring Security | `AuthenticationEntryPoint` y `AccessDeniedHandler` que escriben JSON |
| `curl` enviaba JSON malformado desde PowerShell | Comillas interpretadas por la consola | Se usaron archivos `.json` con `--data-binary "@archivo"` |
| Tabla de calificaciones con scroll horizontal | Ancho mínimo mayor al panel | Se compactó la tabla (fecha dentro de la evaluación) y se redujo el ancho mínimo |
| Acentos inconsistentes en datos demo | Semillas sin tildes | Se normalizaron nombres, carreras y mensajes en UTF-8 |

---

## 7. Fase 5 · Cuestionario consolidado

### Bloque I · Arquitectura web e integración API REST

**1. ¿Qué función cumple `fetch()` en la integración frontend-backend?**

`fetch()` es la API nativa del navegador para realizar peticiones HTTP asíncronas. Permite solicitar datos a la API (GET), enviar formularios (POST/PUT), eliminar recursos (DELETE), adjuntar cabeceras y leer la respuesta. En el proyecto se encapsula en `src/services/api.js`, que añade `credentials: 'include'`, serializa el cuerpo con `JSON.stringify`, convierte la respuesta a JSON y normaliza los errores para que las páginas no repitan esa lógica.

**2. ¿Cuál es la diferencia entre una solicitud GET y una POST?**

GET recupera un recurso sin modificarlo: los parámetros viajan en la URL, es idempotente y puede almacenarse en caché. POST envía datos en el cuerpo para crear o procesar un recurso; no es idempotente y no se cachea por defecto. En el sistema, `GET /api/estudiantes` lista el directorio y `POST /api/estudiantes` crea un expediente nuevo.

**3. ¿Qué función cumple `JSON.stringify()`?**

Convierte un objeto o arreglo de JavaScript en una cadena con formato JSON, que es el formato que viaja en el cuerpo de la petición. El backend la deserializa a un DTO de Java. Es imprescindible para enviar `{ nombre: "Ana" }` como `{"nombre":"Ana"}`; no se usa con `FormData` ni con cuerpos binarios.

**4. ¿Por qué React no debe conectarse directamente a la base de datos?**

Porque el navegador no puede ni debe tener credenciales de PostgreSQL: quedarían expuestas en el código y cualquier usuario podría leer o alterar toda la base. Además, React se ejecuta en el cliente y no puede aplicar reglas de negocio, validaciones de integridad ni autorización confiables. El backend centraliza la seguridad, valida los datos, aplica transacciones y expone solo lo necesario mediante DTOs.

**5. ¿Qué es CORS y por qué es necesario configurarlo?**

CORS (*Cross-Origin Resource Sharing*) es el mecanismo que permite al navegador aceptar respuestas de un origen distinto al de la página. Por la política de mismo origen, una página en `localhost:5173` no puede leer respuestas de `localhost:8081` salvo que el servidor lo autorice con cabeceras como `Access-Control-Allow-Origin`, `Access-Control-Allow-Methods` y `Access-Control-Allow-Credentials`. Se configuró un origen exacto y credenciales para que la cookie de sesión funcione.

**6. ¿Qué ventajas ofrece centralizar las llamadas a la API en una carpeta `services`?**

Evita duplicar la URL base, las cabeceras y el manejo de errores; facilita cambiar el backend o el formato de respuesta en un solo lugar; mejora la legibilidad de los componentes; permite reutilizar funciones y escribir pruebas o mocks; y unifica decisiones sensibles como `credentials: 'include'` y el tratamiento global del 401.

### Bloque II · Manejo de estado en React

**7. ¿Qué es el estado en una aplicación frontend y cuál es su importancia?**

Es el conjunto de datos que determinan lo que se muestra en un momento dado: formularios, listas, filtros, indicadores de carga, errores y sesión. Cuando el estado cambia, React vuelve a renderizar las partes afectadas. Su importancia radica en que permite interfaces reactivas y coherentes; un estado mal diseñado produce datos duplicados, pantallas desincronizadas y errores difíciles de rastrear.

**8. ¿Qué diferencias existen entre `props` y `state` en React?**

Las `props` son valores que el componente recibe de su padre y no debe modificar; son su configuración. El `state` es información interna que el componente controla y actualiza mediante un setter. En el proyecto, `DashboardAdmin` pasa la lista filtrada por props a `ListaEstudiantes`, mientras que la búsqueda y la lista viven en el estado del padre. Cuando un dato debe compartirse, se eleva al ancestro común.

**9. ¿Para qué se utiliza el Hook `useState`?**

Para declarar estado local en componentes funcionales. Devuelve el valor actual y una función para actualizarlo; al invocarla, React programa un nuevo render. Se usa en el login (usuario, contraseña, visibilidad), en el buscador, en los campos del formulario, en los formularios de calificaciones y en los mensajes de error.

**10. ¿Qué significa elevar el estado (*Lifting State Up*)?**

Consiste en mover el estado al ancestro común más cercano de los componentes que lo necesitan y pasarlo hacia abajo mediante props y callbacks. Así se evita duplicar la fuente de verdad. En el sistema, `busqueda` vive en `DashboardAdmin` porque el buscador y la lista deben compartirla; el formulario recibe `estudianteEditando` y notifica los cambios al padre.

**11. ¿Cuál es la diferencia entre Context API y Redux Toolkit?**

Context API es una herramienta nativa para compartir un valor con un árbol de componentes sin pasar props manualmente; es ideal para temas, idioma o autenticación. Redux Toolkit es una librería de gestión de estado global con store, slices, reducers, middleware, herramientas de desarrollo y soporte para lógica asíncrona. Context puede ser suficiente para un valor estable, pero un estado complejo con muchas acciones y actualizaciones frecuentes se organiza mejor con Redux Toolkit. En este proyecto se usó Context para la sesión y `useReducer` para el estado complejo del módulo de estudiantes.

**12. ¿En qué situaciones resulta conveniente utilizar `useReducer`?**

Cuando el estado tiene varias piezas relacionadas y transiciones bien definidas, cuando la siguiente versión depende de la anterior, cuando se quiere centralizar la lógica y facilitar las pruebas, o cuando `useState` empieza a acumular muchos setters. El reducer de estudiantes maneja lista, carga, error y elemento en edición con acciones explícitas (`FETCH_START`, `ADD_ESTUDIANTE`, etc.), lo que hace el flujo predecible.

**13. ¿Qué diferencia existe entre el estado de cliente y el estado de servidor?**

El estado de cliente es efímero y vive en el navegador: formularios, modales, filtros, pestaña activa, usuario autenticado. El estado de servidor es la fuente persistente y compartida: estudiantes, cursos y notas en PostgreSQL. El cliente mantiene una copia para mostrar y debe sincronizarla mediante peticiones, manejar carga, errores, caché e invalidación. Herramientas como TanStack Query están especializadas en este último; en el proyecto se combinó `useReducer` para la copia local con `fetch` para sincronizarla.

### Bloque III · Autenticación, sesiones y seguridad

**14. ¿Por qué HTTP es considerado un protocolo sin estado?**

Porque cada solicitud es independiente: el servidor no recuerda quién hizo la anterior. Esto simplifica el escalado, pero obliga a enviar un identificador en cada petición para mantener la identidad. Las sesiones y las cookies resuelven esa limitación: el servidor guarda el estado y el navegador envía el `JSESSIONID`; con JWT, el estado viaja firmado en el token.

**15. ¿Qué diferencia existe entre una cookie y una sesión administrada por el servidor?**

La cookie es un mecanismo de almacenamiento y transporte del navegador: pequeños pares clave-valor que se envían en las cabeceras. La sesión es el estado que el servidor guarda para un usuario, identificado por un session ID. La cookie transporta ese ID, pero no contiene los datos de la sesión. La cookie puede ser `HttpOnly`, `Secure` y `SameSite`; la sesión puede expirar e invalidarse en el servidor, lo que permite un logout real.

**16. ¿Cuáles son las diferencias entre `localStorage` y `sessionStorage`?**

Ambos son Web Storage, accesibles solo desde JavaScript del mismo origen y con capacidad del orden de megabytes. `localStorage` persiste hasta que se borra explícitamente y se comparte entre pestañas del mismo origen; `sessionStorage` dura lo que dura la pestaña o ventana. Ninguno es `HttpOnly`, por lo que un ataque XSS podría leerlos. Por eso este proyecto usa una cookie `HttpOnly` para la sesión y no guarda el identificador en storage.

**17. ¿Qué es JWT y cuál es su utilidad en una API REST?**

JWT (*JSON Web Token*) es un estándar de token firmado con tres partes: header, payload y signature. El payload contiene claims (usuario, rol, expiración) y la firma permite verificar que no fue alterado. Es útil en APIs stateless, microservicios y clientes móviles porque el servidor no necesita guardar la sesión. Su limitación es la revocación: un token válido sigue siéndolo hasta expirar, salvo que se implementen listas de revocación o tokens de corta duración con refresh tokens.

**18. ¿Cuál es la diferencia entre OAuth 2.0 y OpenID Connect?**

OAuth 2.0 es un marco de autorización delegada: permite que una aplicación obtenga un *access token* con ciertos permisos (*scopes*) para acceder a recursos de otro servicio, sin compartir la contraseña. OpenID Connect (OIDC) es una capa de identidad construida sobre OAuth 2.0: añade autenticación y un *ID Token* (JWT) con datos del usuario, además del endpoint UserInfo. En resumen, OAuth responde “qué puede hacer esta aplicación” y OIDC responde “quién es el usuario”.

**19. ¿Qué es un ataque de secuestro de sesión (*Session Hijacking*)?**

Es el robo o uso no autorizado del identificador de sesión de otra persona para suplantarla. Puede ocurrir por XSS, sniffing en redes sin HTTPS, malware, cookies sin `HttpOnly`/`Secure`, o por *session fixation*, donde el atacante fuerza un ID conocido antes del login. Se mitiga con HTTPS, cookies `HttpOnly` y `Secure`, `SameSite`, regeneración del ID al autenticar, expiración corta, invalidación en el servidor y una política CSP estricta.

**20. ¿Por qué es importante invalidar una sesión cuando el usuario cierra sesión?**

Porque si el identificador sigue siendo válido en el servidor, cualquiera que lo haya copiado puede seguir usándolo aunque el usuario crea que cerró sesión. Invalidar la `HttpSession` elimina el estado y hace que el `JSESSIONID` deje de servir; además se limpia el `SecurityContext`. En equipos compartidos esto evita que la siguiente persona acceda al expediente. El proyecto implementa `session.invalidate()` y `SecurityContextHolder.clearContext()`; la cookie puede permanecer en el navegador, pero ya no autentica.

---

## 8. Conclusiones

1. La separación frontend/backend permitió aplicar seguridad real: el navegador nunca accede a PostgreSQL y toda operación pasa por reglas de autorización.
2. La cookie `HttpOnly` con sesión en servidor cumple el objetivo de la actividad y permite un logout efectivo, algo que no ocurre con un token guardado en `localStorage`.
3. `useReducer` simplificó el estado del módulo de estudiantes: las transiciones quedaron explícitas y la interfaz se actualiza sin recargar.
4. La validación en dos capas (Bean Validation y formulario) y el manejo global de errores producen mensajes claros y evitan datos inconsistentes.
5. Las pruebas confirmaron los códigos `200/201/400/401/403/409`, la persistencia en PostgreSQL y el bloqueo de rutas por rol.
6. Queda como mejora para producción habilitar CSRF, usar HTTPS con `Secure=true`, externalizar credenciales y agregar pruebas automatizadas de integración y componentes.

---

## 9. Anexos

### 9.1 Ejecución rápida

```powershell
# Base de datos
psql -U postgres -c "CREATE DATABASE sistema_universitario;"

# Backend (http://localhost:8081)
cd backend
.\mvnw.cmd spring-boot:run

# Frontend (http://localhost:5173)
cd frontend-universidad
npm install
npm run dev
```

### 9.2 Credenciales de demostración

| Rol | Usuario | Contraseña |
| --- | --- | --- |
| ADMIN | `admin` | `admin123` |
| DOCENTE | `docente` | `docente123` |
| ESTUDIANTE | `estudiante` | `estudiante123` |

### 9.3 Colección Postman

`postman/SistemaUniversitario.postman_collection.json` incluye login de los tres roles, pruebas de sesión, CRUD de estudiantes y registro de calificaciones. Postman conserva la cookie `JSESSIONID` automáticamente entre peticiones.

### 9.4 Comandos de verificación

```powershell
# Pruebas del backend
cd backend
.\mvnw.cmd test

# Build del frontend
cd frontend-universidad
npm run build
```
