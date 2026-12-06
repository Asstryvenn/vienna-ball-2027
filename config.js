// Подключение к базе Supabase. Оба значения публичные (их видит любой браузер),
// данные защищены правилами доступа в базе (backend/schema.sql).
// Где взять: Supabase → Project Settings → API → Project URL и publishable (anon) key.
window.VB_CONFIG = {
  supabaseUrl: "",
  supabaseKey: "",
  // вход через Google (включите провайдер Google в Supabase → Authentication → Providers)
  google: true,
  // вход по коду на почту (для учеников нужен свой SMTP в Supabase, иначе письма не дойдут)
  emailCode: true
};
