/**
 * Aviso ligero entre islotes cuando cambia la cuenta.
 *
 * El menú de la barra lateral y el de la cabecera son islotes independientes y
 * se conservan entre páginas, así que no vuelven a consultar la sesión por su
 * cuenta. Cuando el perfil guarda un nombre visible nuevo avisa con este evento
 * y los menús vuelven a leer la cuenta.
 */
const ACCOUNT_UPDATED_EVENT = 'benkyo:account-updated';

/** Avisa a los menús de cuenta de que la fila de `accounts` ha cambiado. */
export function notifyAccountUpdated(): void {
	if (typeof window !== 'undefined') {
		window.dispatchEvent(new Event(ACCOUNT_UPDATED_EVENT));
	}
}

/** Se suscribe al aviso de cuenta actualizada y devuelve cómo desuscribirse. */
export function onAccountUpdated(listener: () => void): () => void {
	if (typeof window === 'undefined') {
		return () => {};
	}

	window.addEventListener(ACCOUNT_UPDATED_EVENT, listener);

	return () => window.removeEventListener(ACCOUNT_UPDATED_EVENT, listener);
}
