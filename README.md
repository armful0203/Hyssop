# HYSSOP

Landing estática implementada a partir de los frames de escritorio, tablet, móvil y menú lateral del [diseño de Figma](https://www.figma.com/design/dutuLVFqdwmJ4X3Ttfu8US/Sin-t%C3%ADtulo?node-id=4-22808).

Astro 7, TypeScript, HTML semántico, CSS propio y JavaScript nativo. Sin React, Tailwind ni bibliotecas de animación. Montserrat e Inter se sirven localmente mediante los paquetes de fuentes; los iconos SVG son los originales de Figma. No hay solicitudes a Figma ni a Google Fonts en producción.

## Instalación y desarrollo

Requiere Node.js 24 y npm. Desde esta carpeta:

```sh
npm ci
npm run dev
```

Abre la dirección local que muestra Astro, normalmente http://localhost:4321.

## Comprobaciones y compilación

```sh
npm run check
npm test
npm run build
npm run preview
```

`build` genera el sitio estático en `dist/`. `preview` sirve esa compilación. Las pruebas del formulario usan respuestas simuladas; no envían correos ni conectan servicios externos.

## Estructura

```text
src/
  components/
    atoms/        # Marca, botones, iconos, etiquetas
    molecules/    # Encabezados, tarjetas y campos
    organisms/    # Secciones y formulario
    templates/    # Composición de la landing
  layouts/        # Documento HTML y metadatos
  pages/          # Ruta de entrada
  data/           # Contenido, enlaces, recursos y configuración
  scripts/        # Navegación y envío del formulario
  styles/global.css
public/icons/     # SVG locales de Figma
tests/            # Comportamiento de envío, duplicados y errores
```

Los estilos de cada componente están en su archivo `.astro`. `global.css` contiene las variables, fuentes, reglas base y utilidades compartidas. Los breakpoints de implementación son 600 y 1200 px, manteniendo las composiciones de los tres frames de referencia. Los contenedores se adaptan al ancho disponible; no usan dimensiones fijas de pantalla.

## Contenido y recursos

- `src/data/content.ts`: textos y navegación del diseño.
- `src/data/settings.ts`: datos de contacto, enlaces legales, imágenes y opciones de formulario.
- `src/data/icons.ts`: rutas y dimensiones originales de los iconos.

Por petición del propietario, teléfono, correo, horario, WhatsApp, cobertura, ubicación y enlaces legales están vacíos. No se crean enlaces ficticios. Los textos legales sin destino se muestran como texto sin enlace. La marca tipográfica del diseño se conserva; `logo.jpeg` permanece intacto en la raíz y no se utiliza como recurso final.

El espacio visual del hero conserva la proporción 16:9, el fondo y el borde del diseño, sin imágenes inventadas ni leyendas de recurso pendiente. Para añadir la fotografía, guarda el archivo en `public/` y configura `heroImage` y `heroImageAlt`. El logo definitivo se configura con `logo` y `logoAlt`; ajusta su caja al recurso aprobado. No se han inventado otras fotografías.

## Formulario

El formulario envía un POST JSON a `/api/cotizacion`. La función verifica el origen, valida los campos y comprueba el token de Turnstile antes de pedir a Resend que entregue un correo en texto plano a `administracion@hyssopecu.com`. El firewall de Vercel limita esta ruta a 10 solicitudes POST por minuto por IP.

1. Crea un widget Turnstile autorizado para el dominio de la página y configura `PUBLIC_TURNSTILE_SITE_KEY` y `TURNSTILE_SECRET_KEY` en Vercel.
2. Verifica el dominio remitente en Resend. Configura `RESEND_API_KEY` con permiso de envío y `QUOTE_FROM_EMAIL` con la dirección remitente del dominio verificado.
3. Configura `QUOTE_ORIGIN` con el origen HTTPS exacto de la página, sin barra final. Completa y aprueba el aviso local antes de configurar `PUBLIC_PRIVACY_URL=/privacidad` o la URL aprobada.
4. Vuelve a desplegar y confirma la recepción de una cotización de prueba en el buzón. Las pruebas locales simulan a Cloudflare y Resend.

Consulta `.env.example` para los nombres de las variables. Solo las variables con prefijo `PUBLIC_` se exponen a la compilación del cliente. Los valores privados se guardan en el entorno de la función.

## Accesibilidad e interacciones

Incluye enlace para saltar al contenido, estructura de encabezados, etiquetas de formulario, foco visible y navegación por teclado. El menú utiliza un diálogo modal con fondo inerte, ciclo de foco, cierre con Escape, cierre al elegir un enlace y retorno del foco. Los botones Cotizar seleccionan el servicio correspondiente en el formulario. Ver detalles lleva a las características existentes de cada tarjeta, sin inventar una página o modal.

Las transiciones y el desplazamiento suave respetan `prefers-reduced-motion`. No se añaden animaciones de entrada ajenas al diseño.

## Vercel desde GitHub

Repositorio del proyecto: [armful0203/Hyssop](https://github.com/armful0203/Hyssop). El sitio aún no se ha desplegado. Para publicarlo cuando se autorice:

1. Mantén actualizado el repositorio de GitHub, incluyendo `package-lock.json` y excluyendo los archivos indicados en `.gitignore`.
2. Importa ese repositorio en Vercel.
3. Selecciona Astro como framework y Node.js 24.x.
4. Usa `npm ci` para instalar, `npm run build` para compilar y `dist` como carpeta de salida. `vercel.json` ya contiene la configuración de compilación.
5. Configura las variables de cotizaciones según la sección Formulario. Si cambia una variable pública, vuelve a desplegar.

Al ser una compilación estática, no necesita adaptador de Vercel. Véase la [guía oficial de Astro para Vercel](https://docs.astro.build/en/guides/deploy/vercel/).

## Revisión realizada

- Compilación estática y análisis de TypeScript.
- Cuatro pruebas de la lógica del formulario: sin conexión, bloqueo de duplicados, éxito y recuperación ante errores HTTP o de red.
- Revisión visual de escritorio, tablet y móvil, incluyendo las secciones completas y los iconos locales.
- Menú con teclado, ciclo de foco, Escape, navegación a secciones y preselección de servicio.
- Ausencia de desbordamiento horizontal y de imágenes rotas en las vistas revisadas.

La entrega conserva vacíos los datos y recursos aún no aprobados; por ello la integración real del formulario y los canales de contacto no se han probado.
