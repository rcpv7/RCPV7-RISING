import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://nkbgplqtcykfzdywhool.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_EigqZjUKjD1cWkTn7t5s8g_NQrIjGl0';

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

// LOGIN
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

  if (botaoEntrar) {
    botaoEntrar.textContent = session ? 'Minha conta' : 'Entrar';
  }
}

botaoEntrar?.addEventListener('click', async () => {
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

document.getElementById('closeLogin')?.addEventListener('click', () => {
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

  if (!result.error && mode === 'signin') {
    atualizarEstadoLogin();
  }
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
    options: {
      redirectTo: 'https://rcpv7.github.io/RCPV7-RISING/'
    }
  });

  if (error) message.textContent = error.message;
});

supabase.auth.onAuthStateChange((_event, session) => {
  if (botaoEntrar) {
    botaoEntrar.textContent = session ? 'Minha conta' : 'Entrar';
  }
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
let usuarioAtual = null;

function chaveFoto() {
  return usuarioAtual ? 'rcpv7_foto_' + usuarioAtual.id : '';
}

function mostrarImagem() {
  if (!preview) return;

  preview.innerHTML = '';

  if (imagemPerfil) {
    const img = document.createElement('img');
    img.src = imagemPerfil;
    img.alt = 'Foto do jogador';
    img.style.cssText =
      'width:100%;height:100%;object-fit:cover;border-radius:50%';

    preview.appendChild(img);
  } else {
    preview.textContent = avatarEscolhido;
  }
}

async function carregarPerfil() {
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    mensagem.textContent = 'Entre na sua conta para acessar seu perfil.';
    return false;
  }

  usuarioAtual = user;

  const perfil = user.user_metadata || {};

  campos.nome.value = perfil.rcpv_nome || '';
  campos.apelido.value = perfil.rcpv_apelido || '';
  campos.equipe.value = perfil.rcpv_equipe || '';
  campos.bio.value = perfil.rcpv_bio || '';

  avatarEscolhido = perfil.rcpv_avatar || '⚽';

  try {
    imagemPerfil = localStorage.getItem(chaveFoto()) || '';
  } catch (erro) {
    imagemPerfil = '';
  }

  mostrarImagem();
  mensagem.textContent = '';

  return true;
}

window.abrirPerfilRCPV = async function() {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    modal.classList.add('show');
    message.textContent = 'Faça login para acessar seu perfil.';
    return;
  }

  const carregou = await carregarPerfil();

  if (carregou) {
    perfilModal.style.display = 'flex';
  }
};

document.querySelector('#comunidade article button')
  ?.addEventListener('click', window.abrirPerfilRCPV);

document.getElementById('fecharPerfil')?.addEventListener('click', () => {
  perfilModal.style.display = 'none';
});

document.querySelectorAll('.avatarChoice').forEach(botao => {
  botao.addEventListener('click', () => {
    imagemPerfil = '';
    avatarEscolhido = botao.textContent.trim();
    mostrarImagem();
  });
});

fotoInput?.addEventListener('change', () => {
  const arquivo = fotoInput.files && fotoInput.files[0];
  if (!arquivo) return;

  if (!arquivo.type.startsWith('image/')) {
    mensagem.textContent = 'Escolha uma imagem JPG, PNG ou WEBP.';
    fotoInput.value = '';
    return;
  }

  if (arquivo.size > 8 * 1024 * 1024) {
    mensagem.textContent = 'A foto deve ter no máximo 8 MB.';
    fotoInput.value = '';
    return;
  }

  mensagem.textContent = 'Carregando foto...';

  // Mostra a foto imediatamente, sem esperar a conversão.
  const urlTemporaria = URL.createObjectURL(arquivo);
  const previa = new Image();

  previa.onload = () => {
    const limite = 480;
    const escala = Math.min(1, limite / Math.max(previa.naturalWidth, previa.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(previa.naturalWidth * escala));
    canvas.height = Math.max(1, Math.round(previa.naturalHeight * escala));
    const contexto = canvas.getContext('2d');

    if (!contexto) {
      mensagem.textContent = 'Não foi possível preparar a foto neste aparelho.';
      URL.revokeObjectURL(urlTemporaria);
      return;
    }

    contexto.drawImage(previa, 0, 0, canvas.width, canvas.height);
    imagemPerfil = canvas.toDataURL('image/jpeg', 0.72);
    mostrarImagem();
    mensagem.textContent = 'Foto carregada! Agora toque em Salvar perfil.';
    URL.revokeObjectURL(urlTemporaria);
  };

  previa.onerror = () => {
    mensagem.textContent = 'Esse formato não abriu. Tente uma foto JPG ou PNG.';
    URL.revokeObjectURL(urlTemporaria);
  };

  previa.src = urlTemporaria;
});

// SALVAR PERFIL NA CONTA
document.getElementById('salvarPerfil')?.addEventListener('click', async () => {
  mensagem.textContent = 'Salvando perfil...';

  const { data: { user }, error: erroUsuario } = await supabase.auth.getUser();

  if (erroUsuario || !user) {
    mensagem.textContent = 'Você precisa entrar na sua conta.';
    return;
  }

  const perfil = {
    rcpv_nome: campos.nome.value.trim(),
    rcpv_apelido: campos.apelido.value.trim(),
    rcpv_equipe: campos.equipe.value.trim(),
    rcpv_bio: campos.bio.value.trim(),
    rcpv_avatar: avatarEscolhido,
    rcpv_perfil_iniciado: true
  };

  const { error } = await supabase.auth.updateUser({
    data: perfil
  });

  if (error) {
    mensagem.textContent = 'Erro ao salvar: ' + error.message;
    return;
  }

  try {
    if (imagemPerfil) {
      localStorage.setItem('rcpv7_foto_' + user.id, imagemPerfil);
    } else {
      localStorage.removeItem('rcpv7_foto_' + user.id);
    }
  } catch (erro) {
    mensagem.textContent =
      'Dados salvos, mas não foi possível guardar a foto neste aparelho.';
    return;
  }

  mensagem.textContent = 'Perfil salvo com sucesso!';
});

mostrarImagem();
