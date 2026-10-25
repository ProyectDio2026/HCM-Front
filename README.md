# Experience Shell

Un solo SPA, un deploy. Los módulos de UI se consumen como rutas de este shell. No hay frontend desplegable por EAS en Fase 1.

| Prefijo | Contenido |
|---|---|
| `/` | Home, branding y sesión |
| `/platform` | IAM, config y features |
| `/mdm` | Steward de maestros |
| `/erp` | ERP |
| `/crm` | CRM |
| `/hcm` | HCM |
| `/bi` | BI operativo |

El menú sale de `GET /v1/experience/navigation`. Un módulo no licenciado no aparece, y una URL directa muestra la pantalla «módulo no licenciado». El deep link no cambia si después se compra ese EAS.

El framework de UI es Angular. El módulo HCM se carga en lazy bajo `/hcm`.

```powershell
npm install
npm start
```

El servidor de desarrollo proxifica `/v1` hacia el API de `HCM-Back` en `http://127.0.0.1:8082`. La barra lateral elige el rol y si el tenant tiene HCM licenciado; sin licencia, la ruta muestra «módulo no licenciado».

