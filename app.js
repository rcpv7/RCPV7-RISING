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
  const a = avatarConfig;
  const skin = a.pele;
  const hair = a.corCabelo;
  const shirt = a.blusa;
  const shorts = a.short;
  const brow = a.sobrancelha === 'grossa' ? 4 : a.sobrancelha === 'fina' ? 1.5 : 2.5;
  let hairShape = '';
  if (a.cabelo === 'careca') {
    hairShape = '';
  } else if (a.cabelo === 'longo') {
    hairShape = '<path d="M48 91 Q38 35 84 29 Q132 32 122 91 L126 142 Q116 151 110 133 L111 73 Q85 52 58 73 L57 133 Q49 148 42 137Z" fill="'+hair+'"/>';
  } else if (a.cabelo === 'cacheado' || a.cabelo === 'crespo') {
    hairShape = '<path d="M48 76 Q42 59 51 47 Q49 35 64 34 Q70 22 83 29 Q98 20 107 34 Q124 31 126 49 Q135 62 121 80 L113 69 Q84 51 57 70Z" fill="'+hair+'"/><g fill="'+hair+'"><circle cx="54" cy="48" r="8"/><circle cx="67" cy="35" r="9"/><circle cx="84" cy="31" r="9"/><circle cx="102" cy="36" r="9"/><circle cx="119" cy="49" r="8"/></g>';
  } else if (a.cabelo === 'degrade') {
    hairShape = '<path d="M49 77 Q45 37 84 33 Q123 36 119 77 L109 65 Q84 53 59 68Z" fill="'+hair+'"/><path d="M49 72 Q47 91 52 100 M119 72 Q121 91 116 100" stroke="'+hair+'" stroke-width="5" fill="none"/>';
  } else {
    hairShape = '<path d="M49 77 Q45 37 84 33 Q123 36 119 77 L109 65 Q84 53 59 68Z" fill="'+hair+'"/>';
  }
  let facialHair = '';
  if (a.barba === 'bigode') facialHair = '<path d="M65 91 Q75 84 84 91 Q94 84 103 91 Q97 101 85 96 Q73 101 65 91Z" fill="'+hair+'"/>';
  if (a.barba === 'cavanhaque') facialHair = '<path d="M75 103 Q84 110 94 103 L91 117 Q84 123 78 117Z" fill="'+hair+'"/><path d="M67 96 Q72 101 77 99 M92 99 Q98 101 102 96" stroke="'+hair+'" stroke-width="3" fill="none"/>';
  if (a.barba === 'barba') facialHair = '<path d="M52 88 Q53 116 70 124 Q84 132 98 124 Q115 116 116 88 L106 99 Q84 113 62 99Z" fill="'+hair+'"/>';
  let accessory = '';
  if (a.acessorio === 'oculos') accessory = '<g fill="none" stroke="#18221c" stroke-width="3"><rect x="61" y="76" width="19" height="13" rx="5"/><rect x="88" y="76" width="19" height="13" rx="5"/><path d="M80 81 L88 81"/></g>';
  if (a.acessorio === 'brinco') accessory = '<circle cx="119" cy="96" r="3.5" fill="#f2cf69"/>';
  if (a.acessorio === 'corrente') accessory = '<path d="M67 137 Q84 157 101 137" fill="none" stroke="#f2cf69" stroke-width="3"/><path d="M84 151 l-4 5 4 5 4-5Z" fill="#f2cf69"/>';
  if (a.acessorio === 'relogio') accessory = '<rect x="111" y="174" width="8" height="14" rx="3" fill="#e9c65e" stroke="#8c7131"/>';
  if (a.acessorio === 'bone') accessory = '<path d="M45 64 Q84 17 123 64 L122 72 L46 72Z" fill="#54b96b" stroke="#d8f0dc" stroke-width="2"/><path d="M83 64 Q117 59 132 73 Q108 80 83 72Z" fill="#3a914e"/>';
  const shoes = a.calcado === 'chinelo'
    ? '<path d="M48 224 Q62 218 78 224 L78 232 L48 232Z M91 224 Q108 218 122 224 L122 232 L91 232Z" fill="#e9e9e9" stroke="#aeb8b0"/><path d="M55 224 L64 214 L72 224 M98 224 L107 214 L115 224" stroke="#303a33" stroke-width="3" fill="none"/>'
    : '<path d="M48 218 L79 218 L82 229 Q69 237 43 232 Q40 226 48 218Z M89 218 L119 218 Q128 226 124 232 Q99 237 87 229Z" fill="'+(a.calcado === 'chuteira' ? '#e6e6e6' : '#f7f7f7')+'" stroke="#aab4ac" stroke-width="1.5"/>'+(a.calcado === 'chuteira' ? '<path d="M49 232 l-2 5 M61 233 l-1 5 M104 233 l1 5 M118 232 l2 5" stroke="#e6c75b" stroke-width="2"/>' : '');
  preview.innerHTML = `<svg viewBox="0 0 168 244" role="img" aria-label="Boneco de jogador personalizado">
    <defs><linearGradient id="peleGrad" x2="0" y2="1"><stop stop-color="${skin}"/><stop offset="1" stop-color="${skin}" stop-opacity=".88"/></linearGradient><linearGradient id="camisaGrad" x2="0" y2="1"><stop stop-color="${shirt}"/><stop offset="1" stop-color="${shirt}" stop-opacity=".72"/></linearGradient></defs>
    <ellipse cx="84" cy="236" rx="48" ry="6" fill="#000" opacity=".35"/>
    <path d="M68 117 L100 117 L103 139 L65 139Z" fill="url(#peleGrad)"/>
    <path d="M55 132 Q84 121 113 132 L128 190 Q106 199 84 198 Q61 199 40 190Z" fill="url(#camisaGrad)" stroke="#ffffff" stroke-opacity=".3" stroke-width="2"/>
    <path d="M67 132 L84 145 L101 132 L96 151 L84 157 L72 151Z" fill="#ffffff" opacity=".82"/>
    <path d="M78 145 L84 153 L90 145" fill="none" stroke="#dce6dd" stroke-width="2"/>
    <path d="M52 139 Q43 145 37 174 L48 181 L65 153 M116 139 Q125 145 131 174 L120 181 L103 153" fill="none" stroke="url(#peleGrad)" stroke-width="12" stroke-linecap="round"/>
    <path d="M37 173 L47 178 L51 188 Q44 193 38 186Z M131 173 L121 178 L117 188 Q124 193 130 186Z" fill="url(#peleGrad)"/>
    <path d="M62 190 Q84 196 106 190 L103 219 L90 223 L84 220 L78 223 L65 219Z" fill="${shorts}" stroke="#ffffff" stroke-opacity=".25" stroke-width="2"/>
    <path d="M84 198 L84 219" stroke="#ffffff" stroke-opacity=".25" stroke-width="2"/>
    <path d="M68 217 L81 217 L79 229 L56 229 L55 225Z M88 217 L101 217 L113 225 L112 229 L89 229Z" fill="url(#peleGrad)"/>
    ${shoes}
    <ellipse cx="84" cy="79" rx="35" ry="43" fill="url(#peleGrad)" stroke="#8c5d46" stroke-opacity=".25"/>
    <path d="M49 79 Q42 72 47 85 Q49 96 56 96 M119 79 Q126 72 121 85 Q119 96 112 96" fill="${skin}" stroke="#8c5d46" stroke-opacity=".3"/>
    ${hairShape}
    <path d="M64 76 Q72 72 79 76 M90 76 Q98 72 105 76" stroke="${hair}" stroke-width="${brow}" stroke-linecap="round" fill="none"/>
    <ellipse cx="72" cy="86" rx="3.2" ry="4" fill="#202820"/><ellipse cx="97" cy="86" rx="3.2" ry="4" fill="#202820"/>
    <circle cx="73" cy="85" r="1" fill="#fff"/><circle cx="98" cy="85" r="1" fill="#fff"/>
    <path d="M84 87 L80 99 Q84 102 88 99" stroke="#a66d53" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M75 108 Q84 114 94 108" stroke="#8c4b46" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    ${facialHair}${accessory}
    <path d="M57 162 L65 166 M111 162 L103 166" stroke="#fff" stroke-opacity=".18" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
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
