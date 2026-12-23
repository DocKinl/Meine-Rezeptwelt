/**
 * Zentrale Konfiguration für Dominic's Rezeptwelt.
 * Alle wichtigen Flags und Konstanten befinden sich gebündelt an dieser Stelle.
 */

/**
 * Konfigurierbare PIN für den Ersteller-Modus (leicht hier austauschbar).
 * Hinweis: Rein clientseitiger Schutz gegen versehentliches Ändern durch Besucher.
 */
export const CREATOR_PIN = '1234';

/**
 * Feature-Flags für die vorbereitete Benutzeranmeldung.
 * Zum späteren Andocken eines echten Providers (z. B. Firebase Auth)
 * diese Werte umschalten und die Implementierung in src/context/AuthContext.tsx austauschen.
 */
export const AUTH_ENABLED = false;
export const AUTH_MODE: 'local-demo' | 'firebase' = 'local-demo';
