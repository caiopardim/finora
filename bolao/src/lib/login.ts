/** O participante entra com um login simples; o Supabase Auth exige email, então completamos com um domínio interno. */
export const LOGIN_RE = /^(?=.{3,40}$)[a-z0-9]+([._-][a-z0-9]+)*$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const normalizeLogin = (s: string) => s.trim().toLowerCase();
export const isValidLogin = (s: string) => LOGIN_RE.test(s) || (EMAIL_RE.test(s) && s.length <= 120);
export const loginToEmail = (s: string) => (s.includes('@') ? s : `${s}@bolao.local`);
export const MIN_PASSWORD = 8;
