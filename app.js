
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://nkbgplqtcykfzdywhool.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_EigqZjUKjD1cWkTn7t5s8g_NQrIjGl0';
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const modal = document.getElementById('loginModal');
const message = document.getElementById('authMessage');
const botaoEntrar = document.getElementById('openLogin');

const botaoSair = document.createElement('button');
botaoSair.id = 'sairConta';
botaoSair.textContent = 'Sair da conta';
botaoSair.hidden = true;
document.querySelector('#loginModal .dialog').appendChild(botaoSair);

async function atualizarEstadoLogin() {
  const { data: { session } } = await supabase.auth.getSession();
  if (botaoEntrar) botaoEntrar.textContent = session ? 'Minha conta' : 'Entrar';
}

botaoEntrar.addEventListener('click', async () => {
  const { data: { session } } = await supabase.auth.getSession();
  const form = document.getElementById('authForm');
  const titulo = document.querySelector('#loginModal .dialog h2');
  const dica = document.querySelector('.hint');

  modal.classList.add('show');

  if (session) {
    form.hidden = true;
    dica.hidden = true;
    titulo.textContent = 'Minha conta';
    message.textContent = 'Conectado como: ' + (session.user.email || 'usuário GitHub');
    botaoSair.hidden = false;
  } else {
    form.hidden = false;
    dica.hidden = false;
    titulo.textContent = 'Acessar a RCPV 7 Rising';
    botaoSair.hidden = true;
  }
});

botaoSair.addEventListener('click', async () => {
  const { error } = await supabase.auth.signOut();
  if (error) {
    message.textContent = error.message;
    return;
  }
  location.reload();
});

document.getElementById('closeLogin').addEventListener('click', () => {
  modal.classList.remove('show');
});

async function auth(mode) {
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  message.textContent = 'Conectando...';

  const result = mode === 'signup'
    ? await supabase.auth.signUp({ email, password })
    : await supabase.auth.signInWithPassword({ email, password });

  message.textContent = result.error
    ? result.error.message
    : mode === 'signup'
      ? 'Cadastro enviado. Confira seu e-mail.'
      : 'Login realizado!';
}

document.getElementById('authForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  await auth('signin');
});

document.getElementById('signUp').addEventListener('click', () => auth('signup'));

document.getElementById('githubLogin').addEventListener('click', async () => {
  message.textContent = 'Conectando ao GitHub...';
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'github',
    options: { redirectTo: 'https://rcpv7.github.io/RCPV7-RISING/' }
  });
  if (error) message.textContent = error.message;
});

supabase.auth.onAuthStateChange((_event, session) => {
  if (botaoEntrar) botaoEntrar.textContent = session ? 'Minha conta' : 'Entrar';
});

atualizarEstadoLogin();

// PERFIL DO JOGADOR
const perfilModal = document.getElementById('perfilDireto');
const fotoInput = document.getElementById('fotoPerfil');
const preview = document.getElementById('avatarPreview');
const mensagem = document.getElementById('mensagemPerfil');

const campos = {
  nome: document.getElementById('nomePerfil'),
  apelido: document.getElementById('apelidoPerfil'),
  equipe: document.getElementById('equipePerfil'),
  bio: document.getElementById('bioPerfil')
};

let imagemPerfil = '';
let avatarEscolhido = '⚽';

function mostrarImagem() {
  if (imagemPerfil) {
    preview.innerHTML = '';
    const img = document.createElement('img');
    img.src = imagemPerfil;
    img.alt = 'Foto do jogador';
    img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:50%';
    preview.appendChild(img);
  } else {
    preview.textContent = avatarEscolhido;
  }
}

function carregarPerfil() {
  const salvo = localStorage.getItem('rcpv7_perfil');
  if (!salvo) return;

  try {
    const perfil = JSON.parse(salvo);
    campos.nome.value = perfil.nome || '';
    campos.apelido.value = perfil.apelido || '';
    campos.equipe.value = perfil.equipe || '';
    campos.bio.value = perfil.bio || '';
    imagemPerfil = perfil.imagem || '';
    avatarEscolhido = perfil.avatar || '⚽';
    mostrarImagem();
  } catch (erro) {
    console.error('Não foi possível carregar o perfil:', erro);
  }
}

window.abrirPerfilRCPV = function() {
  carregarPerfil();
  perfilModal.style.display = 'flex';
};

document.querySelector('#comunidade article button')?.addEventListener('click', window.abrirPerfilRCPV);

document.getElementById('fecharPerfil').addEventListener('click', () => {
  perfilModal.style.display = 'none';
});

document.querySelectorAll('.avatarChoice').forEach(botao => {
  botao.addEventListener('click', () => {
    imagemPerfil = '';
    avatarEscolhido = botao.textContent.trim();
    mostrarImagem();
  });
});

fotoInput.addEventListener('change', () => {
  const arquivo = fotoInput.files[0];
  if (!arquivo) return;

  if (!arquivo.type.startsWith('image/')) {
    mensagem.textContent = 'Escolha um arquivo de imagem.';
    return;
  }

  if (arquivo.size > 2 * 1024 * 1024) {
    mensagem.textContent = 'A foto deve ter no máximo 2 MB.';
    fotoInput.value = '';
    return;
  }

  const leitor = new FileReader();
  leitor.onload = () => {
    imagemPerfil = leitor.result;
    mostrarImagem();
    mensagem.textContent = 'Foto selecionada!';
  };
  leitor.readAsDataURL(arquivo);
});

document.getElementById('salvarPerfil').addEventListener('click', () => {
  const perfil = {
    nome: campos.nome.value.trim(),
    apelido: campos.apelido.value.trim(),
    equipe: campos.equipe.value.trim(),
    bio: campos.bio.value.trim(),
    imagem: imagemPerfil,
    avatar: avatarEscolhido
  };

  try {
    localStorage.setItem('rcpv7_perfil', JSON.stringify(perfil));
    mensagem.textContent = 'Perfil salvo com sucesso!';
  } catch (erro) {
    mensagem.textContent = 'Não foi possível salvar. Tente uma foto menor.';
  }
});

mostrarImagem();
