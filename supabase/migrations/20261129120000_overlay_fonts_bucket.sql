-- Fuentes propias de los overlays (plan Premium): un bucket público aparte.
--
-- El de sponsors acepta solo imágenes, y una fuente no se re-codifica: se
-- guarda tal cual. La API (`/api/overlay/fuente`) mira que el archivo SEA una
-- fuente por sus primeros bytes y lo sube con su tipo; la lista de tipos y el
-- tope de 4 MB son la segunda puerta. Público porque OBS la pide sin sesión,
-- con @font-face (Storage contesta con CORS abierto).

BEGIN;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('overlay-fonts', 'overlay-fonts', true, 4194304, ARRAY['font/woff2', 'font/woff', 'font/ttf', 'font/otf'])
ON CONFLICT (id) DO UPDATE
    SET public = EXCLUDED.public,
        file_size_limit = EXCLUDED.file_size_limit,
        allowed_mime_types = EXCLUDED.allowed_mime_types;

COMMIT;
