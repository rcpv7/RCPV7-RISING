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
const avatarPadrao = { pele:'#f1c7a5', cabelo:'curto', corCabelo:'#171717', sobrancelha:'normal', barba:'nenhuma', blusa:'#e43e42', short:'#202a35', calcado:'tenis', acessorio:'nenhum' };
let avatarConfig = {...avatarPadrao};
const avatarCampos = { pele:'avPele', cabelo:'avCabelo', corCabelo:'avCorCabelo', sobrancelha:'avSobrancelha', barba:'avBarba', blusa:'avBlusa', short:'avShort', calcado:'avCalcado', acessorio:'avAcessorio' };
const obter = id => document.getElementById(id);
let usuarioAtual = null;

function chaveFoto() {
  return usuarioAtual ? 'rcpv7_foto_' + usuarioAtual.id : '';
}

function desenharAvatar() {
  const a = avatarConfig;
  let cabelo = '';
  if (a.cabelo !== 'careca') {
    cabelo = a.cabelo === 'longo'
      ? '<path d="M49 75 Q43 38 84 35 Q127 36 123 78 L126 119 L111 119 L109 65 Q84 52 59 69 L58 119 L44 119Z" fill="'+a.corCabelo+'"/>'
      : a.cabelo === 'cacheado' || a.cabelo === 'crespo'
        ? '<path d="M48 76 Q42 43 65 38 Q91 25 112 43 Q132 57 122 79 L113 65 Q99 53 84 58 Q66 55 55 72Z" fill="'+a.corCabelo+'"/>'
        : '<path d="M49 75 Q45 39 84 36 Q120 35 123 76 L111 64 Q84 53 58 70Z" fill="'+a.corCabelo+'"/>';
  }
  const esp = a.sobrancelha === 'grossa' ? 4 : a.sobrancelha === 'fina' ? 1.5 : 2.5;
  let barba = '';
  if (a.barba === 'bigode') barba = '<path d="M65 91 Q75 85 84 91 Q94 85 104 91 Q97 101 85 96 Q73 101 65 91Z" fill="'+a.corCabelo+'"/>';
  if (a.barba === 'cavanhaque') barba = '<path d="M76 101 Q84 107 93 101 L90 115 Q84 121 78 115Z" fill="'+a.corCabelo+'"/>';
  if (a.barba === 'barba') barba = '<path d="M57 91 Q61 113 84 117 Q108 113 112 91 L103 100 Q84 109 66 100Z" fill="'+a.corCabelo+'"/>';
  let acessorio = '';
  if (a.acessorio === 'relogio') acessorio = '<rect x="104" y="143" width="9" height="13" rx="2" fill="#e6c75b"/>';
  if (a.acessorio === 'corrente') acessorio = '<path d="M68 123 Q84 143 101 123" fill="none" stroke="#e6c75b" stroke-width="3"/>';
  if (a.acessorio === 'oculos') acessorio = '<rect x="61" y="75" width="19" height="12" rx="4" fill="none" stroke="#171717" stroke-width="3"/><rect x="88" y="75" width="19" height="12" rx="4" fill="none" stroke="#171717" stroke-width="3"/><path d="M80 80 L88 80" stroke="#171717" stroke-width="3"/>';
  if (a.acessorio === 'brinco') acessorio = '<circle cx="112" cy="91" r="3" fill="#e6c75b"/>';
  if (a.acessorio === 'bone') acessorio = '<path d="M47 59 Q82 20 119 59 L120 66 L48 66Z" fill="#54b96b"/><path d="M84 57 Q117 53 129 66 L84 69Z" fill="#54b96b"/>';
  const calca = a.calcado === 'chinelo'
    ? '<path d="M55 218 L78 218 L76 227 L53 227Z M91 218 L114 218 L116 227 L93 227Z" fill="#dedede"/><path d="M57 218 L67 208 L75 218 M93 218 L103 208 L112 218" stroke="#222" stroke-width="3" fill="none"/>'
    : '<path d="M51 214 L79 214 L81 228 L48 228 Q44 222 51 214 M90 214 L116 214 Q124 222 119 228 L88 228Z" fill="'+(a.calcado === 'chuteira' ? '#d7d7d7' : '#f0f0f0')+'"/>';
  preview.innerHTML = '<svg viewBox="0 0 168 240" role="img" aria-label="Avatar personalizado"><ellipse cx="84" cy="229" rx="43" ry="6" fill="#000" opacity=".35"/><path d="M67 117 L101 117 L106 133 L62 133Z" fill="'+a.pele+'"/><path d="M54 132 Q84 119 114 132 L128 188 L104 195 L64 195 L40 188Z" fill="'+a.blusa+'" stroke="#dce5dd" stroke-opacity=".25" stroke-width="2"/><path d="M62 185 L106 185 L103 215 L84 219 L65 215Z" fill="'+a.short+'"/><path d="M65 211 L81 211 L78 220 L55 220 L55 215Z M88 211 L103 211 L113 220 L90 220Z" fill="'+a.pele+'"/>'+calca+'<path d="M52 137 L39 177 L49 181 L66 150 M115 137 L129 177 L119 181 L102 150" fill="none" stroke="'+a.pele+'" stroke-width="12" stroke-linecap="round"/><ellipse cx="84" cy="81" rx="35" ry="43" fill="'+a.pele+'"/>'+cabelo+'<path d="M65 73 Q73 70 79 73 M90 73 Q98 70 104 73" stroke="'+a.corCabelo+'" stroke-width="'+esp+'" stroke-linecap="round" fill="none"/><ellipse cx="72" cy="83" rx="3" ry="4" fill="#242424"/><ellipse cx="97" cy="83" rx="3" ry="4" fill="#242424"/><path d="M84 83 L80 96 L87 97" stroke="#a66d53" stroke-width="2" fill="none"/><path d="M75 105 Q84 110 94 105" stroke="#7e3e3e" stroke-width="2" fill="none"/>'+barba+acessorio+'</svg>';
}
function mostrarImagem() {
  if (!preview) return;
  if (imagemPerfil) {
    preview.innerHTML = '';
    const img = document.createElement('img');
    img.src = imagemPerfil;
    img.alt = 'Foto do jogador';
    img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:12px';
    preview.appendChild(img);
  } else {
    desenharAvatar();
  }
}
function preencherControlesAvatar() {
  Object.entries(avatarCampos).forEach(([chave,id]) => {
    const campo = obter(id);
    if (campo) campo.value = avatarConfig[chave] || avatarPadrao[chave];
  });
}
Object.entries(avatarCampos).forEach(([chave,id]) => {
  obter(id)?.addEventListener('change', campo => {
    avatarConfig[chave] = campo.target.value;
    imagemPerfil = '';
    mostrarImagem();
  });
});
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
  avatarConfig = {...avatarPadrao, ...(perfil.rcpv_avatar_config || {})};
  preencherControlesAvatar();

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
    rcpv_avatar: 'personalizado',
    rcpv_avatar_config: avatarConfig,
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
