-- Rode UMA vez no SQL Editor, depois de criar seu usuário em
-- Authentication → Users → Add user (com "Auto Confirm User" marcado).
-- Troque o email. Se você também for jogar, informe seu nome no segundo bloco.

insert into public.app_users (id, login, role)
select id, lower(email), 'admin' from auth.users where email = 'SEU_EMAIL_AQUI';

-- Opcional: também disputar o bolão.
-- insert into public.participants (user_id, name)
-- select id, 'SEU NOME' from public.app_users where role = 'admin';
