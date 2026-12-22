import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// Chave publishable é apropriada para uso no navegador.
// Nunca coloque aqui senha do banco ou chave secret/service_role.
const SUPABASE_URL = 'https://nkbgplqtcykfzdywhool.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_EigqZjUKjD1cWkTn7t5s8g_NQrIjGl0';
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const modal = document.getElementById('loginModal');
const message = document.getElementById('authMessage');
document.getElementById('openLogin').addEventListener('click', async () => {
  const { data: { session } } = await supabase.auth.getSession();
  const form = document.getElementById('authForm');
  const titulo = document.querySelector('.dialog h2');
  const dica = document.querySelector('.hint');
  const sair = document.getElementById('sairConta');

  modal.classList.add('show');

  if (session) {
    form.hidden = true;
    dica.hidden = true;
    titulo.textContent = 'Minha conta';
    message.textContent = 'Conectado como: ' + (session.user.email || 'usuário GitHub');
    sair.hidden = false;
  } else {
    form.hidden = false;
    dica.hidden = false;
    titulo.textContent = 'Acessar a RCPV 7 Rising';
    sair.hidden = true;
  }
});

const botaoSair = document.createElement('button');
botaoSair.id = 'sairConta';
botaoSair.textContent = 'Sair da conta';
botaoSair.hidden = true;
document.querySelector('.dialog').appendChild(botaoSair);

botaoSair.addEventListener('click', async () => {
  const { error } = await supabase.auth.signOut();
  if (error) {
    message.textContent = error.message;
    return;
  }
  location.reload();
});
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

atualizarEstadoLogin();// Abrir perfil do jogador
const botaoPerfil = document.getElementById('abrirPerfil');

if (botaoPerfil) {
  const perfilModal = document.createElement('div');
  perfilModal.id = 'perfilModal';
  perfilModal.className = 'modal';

  perfilModal.innerHTML = `
    <div class="dialog">
      <button class="close" id="fecharPerfil">×</button>
      <p class="eyebrow">RCPV 7 RISING</p>
      <h2>Meu perfil</h2>

      <label>Nome do jogador</label>
      <input id="perfilNome" placeholder="Seu nome">

      <label>Apelido no jogo</label>
      <input id="perfilApelido" placeholder="Seu apelido">

      <label>Equipe</label>
      <input id="perfilEquipe" placeholder="Nome da sua equipe">

      <label>Biografia</label>
      <textarea id="perfilBio" placeholder="Fale um pouco sobre você"></textarea>
    </div>
  `;

  document.body.appendChild(perfilModal);

  botaoPerfil.addEventListener('click', () => {
    perfilModal.classList.add('show');
  });

  document.getElementById('fecharPerfil').addEventListener('click', () => {
    perfilModal.classList.remove('show');
  });
}
