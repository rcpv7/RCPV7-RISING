import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// Chave publishable é apropriada para uso no navegador.
// Nunca coloque aqui senha do banco ou chave secret/service_role.
const SUPABASE_URL = 'https://nkbgplqtcykfzdywhool.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_EigqZjUKjD1cWkTn7t5s8g_NQrIjGl0';
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const modal = document.getElementById('loginModal');
const message = document.getElementById('authMessage');
document.getElementById('openLogin').addEventListener('click', () => modal.classList.add('show'));
document.getElementById('closeLogin').addEventListener('click', () => modal.classList.remove('show'));

async function auth(mode) {
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  message.textContent = 'Conectando...';
  const result = mode === 'signup'
    ? await supabase.auth.signUp({ email, password })
    : await supabase.auth.signInWithPassword({ email, password });
  if (result.error) {
    message.textContent = result.error.message;
    return;
  }
  message.textContent = mode === 'signup'
    ? 'Cadastro enviado. Confira seu e-mail se a confirmação estiver ativada.'
    : 'Login realizado. Próxima etapa: perfil e permissões da plataforma.';
}
document.getElementById('authForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  await auth('signin');
});
document.getElementById('signUp').addEventListener('click', async () => auth('signup'));

document.getElementById('githubLogin').addEventListener('click', async () => { message.textContent = 'Conectando ao GitHub...'; const { error } = await supabase.auth.signInWithOAuth({ provider: 'github', options: { redirectTo: 'https://rcpv7.github.io/RCPV7-RISING/' } }); if (error) message.textContent = error.message; });// Reconhecer automaticamente o usuário conectado
const botaoEntrar = document.getElementById('openLogin');

async function atualizarEstadoLogin() {
  const { data: { session } } = await supabase.auth.getSession();

  if (botaoEntrar) {
    botaoEntrar.textContent = session ? 'Minha conta' : 'Entrar';
  }
}

supabase.auth.onAuthStateChange((_event, session) => {
  if (botaoEntrar) {
    botaoEntrar.textContent = session ? 'Minha conta' : 'Entrar';
  }
});

atualizarEstadoLogin();
