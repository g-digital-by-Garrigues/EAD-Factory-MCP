# Create Notification Request

Crea una solicitud de notificación certificada en Notification Manager, añade uno o varios receptores y la envía.

Dos modos de uso:

- **Guiado** (por defecto): solo pasas el asunto y el contenido, te pregunta el resto paso a paso con confirmación final
- **Rápido**: pasas todos los flags y ejecuta directamente

## Uso

```
/create-notification-request <asunto> <contenido> --to "email:Nombre" [--to "email2:Nombre2" ...] [--provider SMTP|NOTICEMAN|NOTICEMAN_AND_WHATSAPP] [--from "email:Nombre"] [--send]
```

**Ejemplos:**
```
# Modo guiado
/create-notification-request "Contrato pendiente de revisión" "<p>Adjuntamos el contrato para su revisión.</p>"

# Modo rápido
/create-notification-request "Aviso de vencimiento" "<p>Su póliza vence el 15 de julio.</p>" --to "ana@cliente.com:Ana Pérez" --provider NOTICEMAN --from "avisos@example.com:Example SL" --send
```

## Instrucciones

Los argumentos son: $ARGUMENTS

---

### PASO 0 — Detectar modo y parsear argumentos

Extrae del string de argumentos:
- `subject`: primer argumento posicional (el asunto)
- `content`: segundo argumento posicional (el contenido, HTML permitido: `<p>`, `<strong>`, `<em>`, `<ul>/<li>`, `<ol>/<li>` únicamente)
- `receivers`: uno o más `--to "email:Nombre"` (puede repetirse)
- `provider`: valor de `--provider` si existe (`SMTP` / `NOTICEMAN` / `NOTICEMAN_AND_WHATSAPP`)
- `sender`: valor de `--from "email:Nombre"` si existe (el remitente)
- `sendNow`: `true` si aparece el flag `--send`

**Modo rápido**: si están presentes `subject`, `content`, al menos un `--to` Y `--provider` (y también `--from` si el canal no es `SMTP`) → salta al PASO 3.

**Modo guiado**: si falta cualquiera de los anteriores → ejecuta el flujo interactivo (PASO 1 y PASO 2).

---

### PASO 1 — Validar contenido

El contenido DEBE ser HTML válido dentro del subconjunto soportado (`<p>`, `<strong>`, `<em>`, `<ul>/<li>`, `<ol>/<li>`). Si el usuario escribió texto plano sin etiquetas, envuélvelo automáticamente en `<p>...</p>` antes de continuar.

---

### PASO 2 — Recopilación guiada (solo en modo guiado)

Haz las preguntas **de una en una**, esperando respuesta del usuario antes de pasar a la siguiente.

**2a. Receptores** (solo si no se pasó ningún `--to`):

> ¿A quién quieres notificar? Indica uno o varios `email:Nombre` separados por comas.
> Ejemplo: `ana@cliente.com:Ana Pérez, juan@cliente.com:Juan López`

**2b. Canal de entrega** (solo si no se pasó `--provider`):

> ¿Qué canal de entrega quieres usar?
> **1. SMTP** — email estándar, no certificado
> **2. NOTICEMAN** — canal certificado propio (entrega electrónica cualificada)
> **3. NOTICEMAN + WhatsApp** — canal certificado más copia por WhatsApp

**2c. Remitente** (solo si el canal es `NOTICEMAN` o `NOTICEMAN_AND_WHATSAPP` y no se pasó `--from`; el canal certificado lo exige):

> ¿Quién figura como remitente? Indica `email:Nombre`.

**2d. Teléfonos** (solo si el canal es `NOTICEMAN_AND_WHATSAPP`):

> ¿Qué teléfono tiene cada receptor, con prefijo internacional? La copia por WhatsApp se envía a ese número.

**2e. Enviar ahora** (solo si no se pasó `--send`):

> ¿Quieres enviarla ahora, o dejarla en borrador para revisarla antes?
> (sí = enviar ahora / no = dejar en borrador)

---

### PASO 3 — Resumen y confirmación

Antes de ejecutar, muestra siempre este resumen y pide confirmación:

```
📋 Resumen de la notificación a crear
────────────────────────────────────
✉️  Asunto:      <subject>
👥 Receptores:  <lista "Nombre <email>", uno por línea>
📡 Canal:       <provider>
🏢 Remitente:   <sender, o "el de la cuenta" si el canal es SMTP y no se indicó>
📤 Envío:       <"Inmediato" o "Guardar como borrador">
────────────────────────────────────
¿Procedemos? (sí/no)
```

Si el usuario responde **no** → cancela:
```
❌ Notificación cancelada.
```

---

### PASO 4 — Crear la solicitud

Llama a `notification_request_create` con:
- `content`: contenido HTML validado en PASO 1
- `language`: `"es_ES"` (o `"en_GB"` si el usuario escribió en inglés)
- `autosend`: siempre `false`. Se envía en el PASO 6, y solo si el usuario lo ha pedido; si no lo indicas se aplica el valor por defecto de la cuenta, que puede ser enviar en el momento

- `data`: el canal y sus datos. Aquí van el asunto y **todos** los receptores; sin `data` la plataforma responde un error 500 sin detalle

Con `SMTP` (`sender` solo si el usuario lo indicó):

```json
{ "provider": "SMTP",
  "smtp": { "subject": "<asunto>", "receiver": [{ "address": "<email>", "name": "<nombre>" }] } }
```

Con `NOTICEMAN` o `NOTICEMAN_AND_WHATSAPP` (el bloque se llama `noticeman` en los dos casos; `sender` y `notificationType` son obligatorios):

```json
{ "provider": "NOTICEMAN",
  "noticeman": { "sender": { "address": "<email>", "name": "<nombre>" },
                 "subject": "<asunto>",
                 "notificationType": "NO_RESPONSE",
                 "receiver": [{ "address": "<email>", "name": "<nombre>", "type": "TO" }] } }
```

Usa `NO_RESPONSE` salvo que el usuario pida que el destinatario responda (`ACCEPTED_OR_NOT`, `RECEIVED_AGREE` o `LONG_RESPONSE`). Con `NOTICEMAN_AND_WHATSAPP`, añade `phone` a cada receptor.

Guarda el `requestId` devuelto — lo necesitas en todos los pasos siguientes.

---

### PASO 5 — Añadir más receptores (solo si el usuario añade alguno después de crearla)

Los receptores del PASO 4 ya están en la solicitud: no los repitas aquí. Para los nuevos, llama a `notification_receiver_add` con:
- `requestId`: el de PASO 4
- `receivers`: un array con un objeto por receptor, cada uno con `provider` (el canal elegido en PASO 2b) y los campos que ese canal requiera (`address`/`name`, y `type` si el canal es `NOTICEMAN`)

Puedes añadir todos los receptores en una sola llamada (el array acepta varios).

---

### PASO 6 — Enviar (solo si `sendNow` es verdadero)

Llama a `notification_request_send` con:
- `requestId`: el de PASO 4

Esta llamada corre como una Task (puede tardar según el número de receptores) — espera a que termine antes de mostrar el resultado.

---

### PASO 7 — Mostrar resultado

**Si se envió (PASO 6 ejecutado):**

```
╔══════════════════════════════════════════════════════════════╗
║              NOTIFICACIÓN CERTIFICADA ENVIADA                ║
║                    Notification Manager                      ║
╚══════════════════════════════════════════════════════════════╝

  ─────────────────────────────────────────────────────────────
  ✉️  Asunto:      <subject>
  🆔 Request ID:  <requestId>
  👥 Receptores:  <cantidad> — <lista "Nombre <email>: <estado>">
  📡 Canal:       <provider>
  ─────────────────────────────────────────────────────────────
  Consulta el estado en cualquier momento con notification_request_status.
╚══════════════════════════════════════════════════════════════╝
```

**Si se dejó en borrador (PASO 6 omitido):**

```
📝 Notificación guardada como borrador.
   Request ID: <requestId>
   Añade más receptores/documentos, o envíala cuando estés listo con notification_request_send.
```

**Error:**
```
❌ Error al crear/enviar la notificación

Paso fallido: <indicar qué paso falló>
Mensaje: <mensaje de error>

💡 Sugerencia: <consejo según el tipo de error>
```

**Errores comunes:**
- `Validation error en content` → El contenido debe ser HTML válido dentro del subconjunto soportado; revisa que no haya etiquetas no permitidas
- `Request not found` → El `requestId` no existe o pertenece a otra sesión; vuelve a crear la solicitud
- `All notifications with this requestId not in DRAFT status` → La solicitud ya fue enviada; usa `notification_request_status` para consultar su estado en lugar de añadir más receptores
