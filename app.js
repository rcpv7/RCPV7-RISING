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
let avatarEscolhido = 'personalizado';
const avatarPadrao = { pele:'#f1c7a5', cabelo:'curto', corCabelo:'#171717', sobrancelha:'normal', barba:'nenhuma', blusa:'#e43e42', short:'#202a35', calcado:'tenis', acessorio:'nenhum' };
let avatarConfig = {...avatarPadrao};
const avatarCampos = { pele:'avPele', cabelo:'avCabelo', corCabelo:'avCorCabelo', sobrancelha:'avSobrancelha', barba:'avBarba', blusa:'avBlusa', short:'avShort', calcado:'avCalcado', acessorio:'avAcessorio' };
const obter = id => document.getElementById(id);
let usuarioAtual = null;

function chaveFoto() {
  return usuarioAtual ? 'rcpv7_foto_' + usuarioAtual.id : '';
}

function desenharAvatar() {
  const a = avatarConfig, skin = a.pele, hair = a.corCabelo;
  const brow = a.sobrancelha === 'grossa' ? 4 : a.sobrancelha === 'fina' ? 1.5 : 2.5;
  let hairShape = '';
  if (a.cabelo === 'cacheado' || a.cabelo === 'crespo') {
    hairShape = '<path d="M45 80 Q39 43 62 34 Q83 18 106 33 Q130 43 123 82 L112 68 Q84 53 56 69Z" fill="'+hair+'"/><g fill="'+hair+'"><circle cx="54" cy="46" r="9"/><circle cx="70" cy="32" r="9"/><circle cx="88" cy="29" r="9"/><circle cx="106" cy="36" r="9"/><circle cx="120" cy="51" r="8"/></g>';
  } else if (a.cabelo === 'longo') {
    hairShape = '<path d="M45 79 Q39 31 84 27 Q129 31 123 80 L128 143 L112 145 L110 69 Q84 51 57 69 L55 145 L40 142Z" fill="'+hair+'"/>';
  } else if (a.cabelo !== 'careca') {
    hairShape = '<path d="M46 79 Q41 34 84 29 Q127 34 122 79 L110 66 Q84 52 57 68Z" fill="'+hair+'"/>';
  }
  let beard = '';
  if (a.barba === 'bigode') beard = '<path d="M65 94 Q75 86 84 94 Q94 86 103 94 Q96 103 84 99 Q72 103 65 94Z" fill="'+hair+'"/>';
  if (a.barba === 'cavanhaque') beard = '<path d="M75 108 Q84 114 94 108 L91 122 Q84 128 78 122Z" fill="'+hair+'"/>';
  if (a.barba === 'barba') beard = '<path d="M50 91 Q53 120 70 130 Q84 137 98 130 Q115 120 118 91 L107 103 Q84 117 61 103Z" fill="'+hair+'"/>';
  let extras = '';
  if (a.acessorio === 'oculos') extras = '<g fill="none" stroke="#18221c" stroke-width="3"><rect x="60" y="78" width="20" height="14" rx="5"/><rect x="88" y="78" width="20" height="14" rx="5"/><path d="M80 84 L88 84"/></g>';
  if (a.acessorio === 'brinco') extras = '<circle cx="120" cy="96" r="4" fill="#f2cf69"/>';
  if (a.acessorio === 'corrente') extras = '<path d="M66 139 Q84 160 102 139" fill="none" stroke="#f2cf69" stroke-width="3"/>';
  if (a.acessorio === 'relogio') extras = '<rect x="115" y="174" width="9" height="15" rx="3" fill="#e9c65e"/>';
  if (a.acessorio === 'bone') hairShape = '<path d="M43 62 Q84 17 125 62 L123 72 L45 72Z" fill="#54b96b" stroke="#d8f0dc" stroke-width="2"/><path d="M83 62 Q118 58 133 73 Q108 81 83 72Z" fill="#3a914e"/>';
  const footwear = a.calcado === 'chinelo'
    ? '<path d="M45 224 Q60 218 79 224 L79 233 L45 233Z M89 224 Q108 218 123 224 L123 233 L89 233Z" fill="#eee"/><path d="M55 224 L64 214 L72 224 M98 224 L107 214 L115 224" stroke="#333" stroke-width="3" fill="none"/>'
    : '<path d="M46 218 L80 218 L82 231 Q65 238 42 233 Q39 225 46 218Z M88 218 L122 218 Q129 225 126 233 Q103 238 86 231Z" fill="#f5f5f5" stroke="#aaa"/>'+(a.calcado === 'chuteira' ? '<path d="M48 233 l-2 5 M62 234 l-1 5 M105 234 l1 5 M120 233 l2 5" stroke="#e6c75b" stroke-width="2"/>' : '');
  preview.innerHTML = '<svg viewBox="0 0 168 246" role="img" aria-label="Boneco de jogador personalizado">'+
    '<ellipse cx="84" cy="238" rx="47" ry="5" fill="#000" opacity=".35"/>'+
    '<path d="M62 185 L106 185 L103 219 L90 224 L84 219 L78 224 L65 219Z" fill="'+a.short+'" stroke="#fff" stroke-opacity=".3"/>'+
    '<path d="M69 216 L81 216 L79 228 L55 228 L54 224Z M87 216 L100 216 L114 224 L113 228 L89 228Z" fill="'+skin+'"/>'+footwear+
    '<path d="M56 132 Q84 121 112 132 L128 190 Q106 198 84 198 Q62 198 40 190Z" fill="'+a.blusa+'" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>'+
    '<path d="M56 139 Q45 145 37 177 L49 184 L66 153 M112 139 Q123 145 131 177 L119 184 L102 153" fill="none" stroke="'+skin+'" stroke-width="13" stroke-linecap="round"/>'+
    '<path d="M69 112 L99 112 L102 140 L66 140Z" fill="'+skin+'"/>'+
    '<ellipse cx="84" cy="77" rx="37" ry="45" fill="'+skin+'" stroke="#704a38" stroke-width="1.5"/>'+
    '<path d="M48 77 Q42 75 45 91 Q48 101 55 99 M120 77 Q126 75 123 91 Q120 101 113 99" fill="'+skin+'" stroke="#704a38"/>'+
    hairShape+
    '<path d="M63 76 Q71 72 79 76 M89 76 Q97 72 105 76" stroke="'+hair+'" stroke-width="'+brow+'" stroke-linecap="round" fill="none"/>'+
    '<ellipse cx="72" cy="87" rx="3.5" ry="4.5" fill="#202820"/><ellipse cx="97" cy="87" rx="3.5" ry="4.5" fill="#202820"/><circle cx="73" cy="86" r="1.2" fill="#fff"/><circle cx="98" cy="86" r="1.2" fill="#fff"/>'+
    '<path d="M84 88 L80 101 Q84 104 88 101 M75 111 Q84 117 94 111" stroke="#8c4b46" stroke-width="2.5" fill="none" stroke-linecap="round"/>'+beard+extras+'</svg>';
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

  avatarEscolhido = perfil.rcpv_avatar || 'personalizado';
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
    const escolha = obter('modoEscolha');
    const area = obter('areaPersonalizacao');
    if (escolha) escolha.hidden = false;
    if (area) area.hidden = true;
    perfilModal.classList.add('show');
    document.body.classList.add('perfil-aberto');
  }
};

document.querySelector('#comunidade article button')
  ?.addEventListener('click', window.abrirPerfilRCPV);

document.getElementById('fecharPerfil')?.addEventListener('click', () => {
  perfilModal.classList.remove('show');
  document.body.classList.remove('perfil-aberto');
});
perfilModal?.addEventListener('click', event => {
  if (event.target === perfilModal) { perfilModal.classList.remove('show'); document.body.classList.remove('perfil-aberto'); }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && perfilModal?.classList.contains('show')) { perfilModal.classList.remove('show'); document.body.classList.remove('perfil-aberto'); }
});


const modoEscolha = obter('modoEscolha');
const areaPersonalizacao = obter('areaPersonalizacao');
obter('escolherAvatar')?.addEventListener('click', () => {
  imagemPerfil = '';
  if (modoEscolha) modoEscolha.hidden = true;
  if (areaPersonalizacao) areaPersonalizacao.hidden = false;
  const editor = obter('avatarEditor');
  if (editor) editor.hidden = false;
  mostrarImagem();
});
obter('escolherFoto')?.addEventListener('click', () => {
  if (modoEscolha) modoEscolha.hidden = true;
  if (areaPersonalizacao) areaPersonalizacao.hidden = false;
  const editor = obter('avatarEditor');
  if (editor) editor.hidden = true;
  fotoInput?.click();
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
