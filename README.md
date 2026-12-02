# CMS FrontEnd

Panel de administración de páginas web desarrollado con React, TypeScript y Vite. Desde una misma interfaz puedes seleccionar un sitio, editar sus contenidos, revisar la vista previa y gestionar plantillas. El panel se comunica con los servicios de [CMS_API](https://github.com/eduardovd2007-sys/CMS_API).

## Ejecutar el panel

Necesitas Node.js y npm. Desde una terminal:

```bash
git clone https://github.com/eduardovd2007-sys/CMS_FrontEnd.git
cd CMS_FrontEnd
npm ci
npm run dev
```

Abre la dirección local que imprime Vite, normalmente `http://localhost:5173`. Inicia la API del sitio que quieras administrar siguiendo el README de CMS_API. En la pantalla de acceso, elige el sitio e introduce la clave que configuraste en su backend.

| Sitio | API en desarrollo | Variable configurada en el backend |
| --- | --- | --- |
| Landing | `http://127.0.0.1:8000` | `LANDING_ADMIN_TOKEN` |
| Blog | `http://127.0.0.1:8002` | `CMS_ADMIN_KEY` |
| CMS Promo | `http://127.0.0.1:8004` | `PROMO_ADMIN_TOKEN` |

## Recorrido por el panel

- **Dashboard.** Consulta los indicadores y el contenido del sitio seleccionado.
- **Editor visual.** Selecciona el contenido, edita sus campos y revisa el resultado en la vista previa. Las operaciones disponibles dependen del sitio activo.
- **Plantillas.** Administra plantillas, personaliza su jerarquía y estilos, y consulta la vista previa antes de exportarlas.

El código está en `src/`. Las carpetas `dashboard/`, `editor/` y `templates/` corresponden a esos módulos. `core/` gestiona el acceso, la navegación y la conexión a las APIs, mientras que `shared/` reúne componentes y estilos reutilizados.

## Compilar y previsualizar

```bash
npm run build
npm run preview
```

El primer comando comprueba los tipos y genera el sitio estático en `dist/`. El segundo permite revisar esa compilación localmente. Para desplegarla, publica el contenido de `dist/` y configura el servidor para dirigir `/landing-api`, `/blog-api` y `/promo-api` a sus respectivos servicios. Los enlaces para abrir las páginas públicas requieren que esos sitios también estén publicados.
