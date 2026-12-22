import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://nkbgplqtcykfzdywhool.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_EigqZjUKjD1cWkTn7t5s8g_NQrIjGl0';

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

// LOGIN
const modal = document.getElementById('loginModal');
const message = document.getElementById('authMessage');
const botaoEntrar = document.getElementById('openLogin');
const accountAvatar = document.getElementById('accountAvatar');
const accountAvatarImage = document.getElementById('accountAvatarImage');
const accountAvatarInitial = document.getElementById('accountAvatarInitial');

const botaoSair = document.createElement('button');
botaoSair.id = 'sairConta';
botaoSair.textContent = 'Sair da conta';
botaoSair.hidden = true;

document.querySelector('#loginModal .dialog').appendChild(botaoSair);

function hasSavedProfile(meta = {}) { return Boolean(meta.rcpv_perfil_iniciado && (meta.rcpv_nome || meta.rcpv_apelido)); }

function atualizarAtalhoJogador(session) {
  const logged = Boolean(session?.user);
  if (botaoEntrar) botaoEntrar.hidden = true;
  if (!logged) {
    if (accountAvatar) accountAvatar.hidden = false;
    if (accountAvatarImage) accountAvatarImage.hidden = true;
    if (accountAvatarInitial) accountAvatarInitial.textContent = '＋';
    return;
  }
  const user = session.user;
  const meta = user.user_metadata || {};
  if (accountAvatar) accountAvatar.hidden = false;
  const foto = (() => { try { return localStorage.getItem('rcpv7_foto_' + user.id) || ''; } catch { return ''; } })();
  const label = (meta.rcpv_apelido || meta.rcpv_nome || user.email || 'R').trim();
  if (accountAvatarInitial) {
    accountAvatarInitial.textContent = label.charAt(0).toUpperCase();
    accountAvatarInitial.hidden = false;
  }
  if (accountAvatarImage) {
    accountAvatarImage.onload = () => {
      accountAvatarImage.hidden = false;
      if (accountAvatarInitial) accountAvatarInitial.hidden = true;
    };
    accountAvatarImage.onerror = () => {
      accountAvatarImage.hidden = true;
      if (accountAvatarInitial) accountAvatarInitial.hidden = false;
    };
    if (foto) {
      accountAvatarImage.hidden = true;
      accountAvatarImage.src = foto;
      if (accountAvatarImage.complete && accountAvatarImage.naturalWidth > 0) {
        accountAvatarImage.hidden = false;
        if (accountAvatarInitial) accountAvatarInitial.hidden = true;
      }
    } else {
      accountAvatarImage.removeAttribute('src');
      accountAvatarImage.hidden = true;
    }
  }
  if (accountAvatar) accountAvatar.setAttribute('aria-label', hasSavedProfile(meta) ? 'Editar perfil do jogador' : 'Criar perfil do jogador');
}
async function atualizarEstadoLogin() {
  const { data: { session } } = await supabase.auth.getSession();
  if (botaoEntrar) botaoEntrar.hidden = true;
  atualizarAtalhoJogador(session);
}

const accountMenu = document.getElementById('accountMenu');
accountAvatar?.addEventListener('click', () => {
  if (!accountMenu) return;
  accountMenu.hidden = !accountMenu.hidden;
  accountAvatar.setAttribute('aria-expanded', String(!accountMenu.hidden));
  if (!accountMenu.hidden) atualizarAcessoAdmin().catch(error => console.error('Erro ao atualizar acesso admin:', error));
});
document.addEventListener('click', event => {
  if (accountMenu && !event.target.closest('.header-account')) {
    accountMenu.hidden = true;
    accountAvatar?.setAttribute('aria-expanded', 'false');
  }
});
document.querySelectorAll('[data-page-link]').forEach(link => {
  link.addEventListener('click', () => {
    const page = link.dataset.pageLink;
    document.querySelectorAll('.app-page').forEach(section => {
      const active = page === 'inicio' ? !['campeonatos', 'jogos', 'classificacao', 'noticias', 'comunidade', 'hall'].includes(section.dataset.page) : section.dataset.page === page;
      section.hidden = !active;
      section.classList.toggle('page-active', active && page !== 'inicio');
    });
    accountMenu && (accountMenu.hidden = true);
    accountAvatar?.setAttribute('aria-expanded', 'false');
    window.scrollTo({top: 0, behavior: 'smooth'});
    history.replaceState(null, '', '#' + page);
  });
});
document.querySelector('[data-account-action="profile"]')?.addEventListener('click', async () => {
  if (accountMenu) accountMenu.hidden = true;
  try { await window.abrirPerfilRCPV(); }
  catch (error) { console.error('Não foi possível abrir o perfil:', error); }
});
const accountModal = document.getElementById('accountManagementModal');
const formatarDataConta = value => value ? new Date(value).toLocaleString('pt-BR',{dateStyle:'medium',timeStyle:'short'}) : 'Não disponível';
async function abrirGerenciamentoConta() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) {
    accountModal?.classList.remove('show');
    modal?.classList.add('show');
    document.querySelector('#loginModal .dialog h2').textContent = 'Acesse sua conta';
    message.textContent = 'Entre com GitHub ou e-mail para consultar o gerenciamento da conta.';
    return;
  }
  const user = session.user;
  const providers = [...new Set([...(user.app_metadata?.providers || []), ...(user.identities || []).map(identity => identity.provider)].filter(Boolean))];
  const providerNames = providers.map(provider => provider === 'github' ? 'GitHub' : provider === 'email' ? 'E-mail e senha' : provider).join(' + ') || 'Login conectado';
  document.getElementById('accountLoginProvider').textContent = providerNames;
  document.getElementById('accountLoginEmail').textContent = user.email || 'O provedor não disponibilizou um e-mail';
  document.getElementById('accountLoginId').textContent = user.id;
  document.getElementById('accountCreatedAt').textContent = formatarDataConta(user.created_at);
  document.getElementById('accountLastSignIn').textContent = formatarDataConta(user.last_sign_in_at);
  document.getElementById('accountPasswordMessage').textContent = '';
  document.getElementById('accountPasswordForm').reset();
  accountModal?.classList.add('show');
}
document.querySelector('[data-account-action="account"]')?.addEventListener('click', async () => {
  if (accountMenu) accountMenu.hidden = true;
  await abrirGerenciamentoConta();
});
document.getElementById('closeAccountManagement')?.addEventListener('click', () => accountModal?.classList.remove('show'));
accountModal?.addEventListener('click', event => { if (event.target === accountModal) accountModal.classList.remove('show'); });
document.getElementById('accountPasswordForm')?.addEventListener('submit', async event => {
  event.preventDefault();
  const password = document.getElementById('newAccountPassword').value;
  const confirmation = document.getElementById('confirmAccountPassword').value;
  const status = document.getElementById('accountPasswordMessage');
  if (password.length < 6) { status.textContent = 'A senha precisa ter pelo menos 6 caracteres.'; return; }
  if (password !== confirmation) { status.textContent = 'As senhas não coincidem.'; return; }
  status.textContent = 'Atualizando senha...';
  const { error } = await supabase.auth.updateUser({ password });
  status.textContent = error ? 'Não foi possível atualizar: ' + error.message : 'Senha atualizada com sucesso.';
  if (!error) event.target.reset();
});
document.getElementById('accountSignOut')?.addEventListener('click', async () => {
  const { error } = await supabase.auth.signOut();
  if (error) { document.getElementById('accountPasswordMessage').textContent = error.message; return; }
  location.reload();
});
function abrirPaginaAtual() {
  const page = location.hash.replace('#','') || 'inicio';
  const known = ['inicio','campeonatos','jogos','classificacao','noticias','comunidade','hall','apresentacao','funcionamento','organizacao','participantes','depoimentos','confianca'];
  const selected = known.includes(page) ? page : 'inicio';
  document.querySelectorAll('.app-page').forEach(section => {
    const active = selected === 'inicio' ? !['campeonatos', 'jogos', 'classificacao', 'noticias', 'comunidade', 'hall'].includes(section.dataset.page) : section.dataset.page === selected;
    section.hidden = !active;
    section.classList.toggle('page-active', active && selected !== 'inicio');
  });
}
window.addEventListener('hashchange', abrirPaginaAtual);
abrirPaginaAtual();

botaoEntrar?.addEventListener('click', async () => {
  const { data: { session } } = await supabase.auth.getSession();

  const form = document.getElementById('authForm');
  const titulo = document.querySelector('#loginModal .dialog h2');
  const dica = document.querySelector('.hint');

  modal.classList.add('show');

  if (session) {
    form.hidden = true;
    dica.hidden = true;
    titulo.textContent = 'Configurações da conta';
    message.textContent = 'Conta conectada: ' + (session.user.email || 'usuário GitHub') + '. Para editar seu jogador, toque na sua foto de perfil.';
    botaoSair.hidden = false;
  } else {
    form.hidden = false;
    dica.hidden = false;
    titulo.textContent = 'Acesse sua conta';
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
    await atualizarEstadoLogin();
    await restaurarCartaoJogador();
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
  atualizarAtalhoJogador(session);
  setTimeout(() => atualizarAcessoAdmin().catch(error => console.error('Erro ao atualizar acesso admin:', error)), 0);
  if (session?.user) {
    setTimeout(() => restaurarCartaoJogador(), 0);
  } else {
    if (playerProfileCard) playerProfileCard.hidden = true;
    if (botaoCriarPerfil) botaoCriarPerfil.hidden = false;
  }
});

atualizarEstadoLogin();

// PERFIL DO JOGADOR
const perfilModal = document.getElementById('perfilDireto');
const fotoInput = document.getElementById('fotoPerfil');
const preview = document.getElementById('avatarPreview');
const playerProfileCard = document.getElementById('playerProfileCard');
const botaoCriarPerfil = document.getElementById('abrirMeuPerfil');
const mensagem = document.getElementById('mensagemPerfil');

const campos = {
  nome: document.getElementById('nomePerfil'),
  apelido: document.getElementById('apelidoPerfil'),
  equipe: document.getElementById('equipePerfil'),
  pais: document.getElementById('paisPerfil'),
  bio: document.getElementById('bioPerfil')
};

let imagemPerfil = '';
const obter = id => document.getElementById(id);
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
    img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:8px';
    preview.appendChild(img);
  } else {
    preview.innerHTML = '<div class="photo-placeholder"><span>＋</span><b>SUA FOTO</b><small>Escolha uma imagem da galeria</small></div>';
  }
}

function atualizarCartaoJogador(perfil = {}) {
  const temPerfil = Boolean(perfil.rcpv_perfil_iniciado && (perfil.rcpv_nome || perfil.rcpv_apelido));
  if (playerProfileCard) playerProfileCard.hidden = !temPerfil;
  if (botaoCriarPerfil) botaoCriarPerfil.hidden = true;
  if (!temPerfil) return;
  const photo = document.getElementById('playerCardPhoto');
  const nickname = document.getElementById('playerCardNickname');
  const name = document.getElementById('playerCardName');
  const country = document.getElementById('playerCardCountry');
  const team = document.getElementById('playerCardTeam');
  const bio = document.getElementById('playerCardBio');
  if (photo) {
    photo.src = imagemPerfil || '';
    photo.alt = 'Foto de ' + (perfil.rcpv_apelido || perfil.rcpv_nome || 'jogador');
    photo.hidden = !imagemPerfil;
  }
  if (nickname) nickname.textContent = perfil.rcpv_apelido || perfil.rcpv_nome || 'Jogador RCPV';
  if (name) name.textContent = perfil.rcpv_nome || '';
  if (country) country.textContent = perfil.rcpv_pais || '';
  if (team) team.textContent = perfil.rcpv_equipe || 'EQUIPE NÃO INFORMADA';
  if (bio) bio.textContent = perfil.rcpv_bio || '';
}
function abrirEdicaoPerfil() {
  window.abrirPerfilRCPV();
}
document.getElementById('editarMeuPerfil')?.addEventListener('click', abrirEdicaoPerfil);
document.getElementById('editarFotoPerfil')?.addEventListener('click', () => {
  abrirEdicaoPerfil().then(() => fotoInput?.click());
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
  campos.pais.value = perfil.rcpv_pais || '';
  campos.bio.value = perfil.rcpv_bio || '';

  try {
    imagemPerfil = localStorage.getItem(chaveFoto()) || '';
  } catch (erro) {
    imagemPerfil = '';
  }

  mostrarImagem();
  atualizarCartaoJogador(perfil);
  atualizarAtalhoJogador({ user });
  mensagem.textContent = '';

  return true;
}

async function restaurarCartaoJogador() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return;
  const carregou = await carregarPerfil();
  if (carregou) {
    atualizarCartaoJogador(session.user.user_metadata || {});
    atualizarAtalhoJogador(session);
  }
}

window.abrirPerfilRCPV = async function() {
  const { data: { session }, error: erroSessao } = await supabase.auth.getSession();
  if (erroSessao) throw erroSessao;
  if (!session?.user) {
    if (modal) modal.classList.add('show');
    if (message) message.textContent = 'Faça login para acessar seu perfil.';
    return;
  }
  const carregou = await carregarPerfil();
  if (!carregou) {
    if (modal) modal.classList.add('show');
    if (message) message.textContent = 'Sua sessão expirou. Entre novamente para acessar seu perfil.';
    return;
  }
  if (!perfilModal) throw new Error('Janela do perfil não encontrada.');
  perfilModal.classList.add('show');
  perfilModal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('perfil-aberto');
};

// Delegação do clique: mantém o botão funcional mesmo após atualizações da interface.
document.addEventListener('click', async event => {
  const botaoPerfil = event.target.closest('#abrirMeuPerfil');
  if (!botaoPerfil) return;
  event.preventDefault();
  botaoPerfil.disabled = true;
  try {
    await window.abrirPerfilRCPV();
  } catch (erro) {
    console.error('Falha ao abrir perfil:', erro);
    if (mensagem) mensagem.textContent = 'Não foi possível abrir o perfil. Atualize a página e tente novamente.';
    if (modal) {
      modal.classList.add('show');
      if (message) message.textContent = 'Entre novamente na sua conta para acessar seu perfil.';
    }
  } finally {
    botaoPerfil.disabled = false;
  }
});

document.getElementById('fecharPerfil')?.addEventListener('click', () => {
  perfilModal.classList.remove('show');
  perfilModal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('perfil-aberto');
});
perfilModal?.addEventListener('click', event => {
  if (event.target === perfilModal) { perfilModal.classList.remove('show'); document.body.classList.remove('perfil-aberto'); }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && perfilModal?.classList.contains('show')) { perfilModal.classList.remove('show'); document.body.classList.remove('perfil-aberto'); }
});


// EDITOR DE ENQUADRAMENTO DA FOTO
let cropImage = null, cropScale = 1, cropX = 0, cropY = 0, cropDragging = false, cropLastX = 0, cropLastY = 0;
const cropModal = obter('cropModal'), cropCanvas = obter('cropCanvas'), cropCtx = cropCanvas?.getContext('2d');
function desenharCrop(){
 if(!cropImage || !cropCtx) return;
 const w=cropCanvas.width,h=cropCanvas.height;
 const base=Math.max(w/cropImage.naturalWidth,h/cropImage.naturalHeight);
 const scale=base*cropScale, dw=cropImage.naturalWidth*scale, dh=cropImage.naturalHeight*scale;
 cropX=Math.min(0,Math.max(w-dw,cropX)); cropY=Math.min(0,Math.max(h-dh,cropY));
 cropCtx.clearRect(0,0,w,h); cropCtx.fillStyle='#080d0a'; cropCtx.fillRect(0,0,w,h);
 cropCtx.drawImage(cropImage,cropX,cropY,dw,dh);
}
function abrirEditorCrop(file){
 const url=URL.createObjectURL(file), img=new Image();
 img.onload=()=>{cropImage=img;cropScale=1;const base=Math.max(cropCanvas.width/img.naturalWidth,cropCanvas.height/img.naturalHeight);cropX=(cropCanvas.width-img.naturalWidth*base)/2;cropY=(cropCanvas.height-img.naturalHeight*base)/2;obter('cropZoom').value='1';desenharCrop();cropModal.classList.add('show');URL.revokeObjectURL(url);};
 img.onerror=()=>{mensagem.textContent='Não foi possível abrir essa imagem.';URL.revokeObjectURL(url);};
 img.src=url;
}
fotoInput?.addEventListener('change',()=>{
 const file=fotoInput.files?.[0]; if(!file)return;
 if(!file.type.startsWith('image/')){mensagem.textContent='Escolha uma imagem JPG, PNG ou WEBP.';fotoInput.value='';return;}
 if(file.size>12*1024*1024){mensagem.textContent='A foto deve ter no máximo 12 MB.';fotoInput.value='';return;}
 abrirEditorCrop(file);
});
obter('cropZoom')?.addEventListener('input',e=>{const old=cropScale;cropScale=Number(e.target.value);const ratio=cropScale/old;cropX=cropCanvas.width/2-(cropCanvas.width/2-cropX)*ratio;cropY=cropCanvas.height/2-(cropCanvas.height/2-cropY)*ratio;desenharCrop();});
cropCanvas?.addEventListener('pointerdown',e=>{cropDragging=true;cropLastX=e.clientX;cropLastY=e.clientY;cropCanvas.setPointerCapture(e.pointerId);});
cropCanvas?.addEventListener('pointermove',e=>{if(!cropDragging)return;const r=cropCanvas.getBoundingClientRect();cropX+=(e.clientX-cropLastX)*cropCanvas.width/r.width;cropY+=(e.clientY-cropLastY)*cropCanvas.height/r.height;cropLastX=e.clientX;cropLastY=e.clientY;desenharCrop();});
['pointerup','pointercancel'].forEach(type=>cropCanvas?.addEventListener(type,()=>cropDragging=false));
obter('cropReset')?.addEventListener('click',()=>{if(!cropImage)return;cropScale=1;obter('cropZoom').value='1';const base=Math.max(cropCanvas.width/cropImage.naturalWidth,cropCanvas.height/cropImage.naturalHeight);cropX=(cropCanvas.width-cropImage.naturalWidth*base)/2;cropY=(cropCanvas.height-cropImage.naturalHeight*base)/2;desenharCrop();});
obter('cropCancel')?.addEventListener('click',()=>{cropModal.classList.remove('show');fotoInput.value='';});
obter('cropConfirm')?.addEventListener('click',()=>{if(!cropCanvas)return;imagemPerfil=cropCanvas.toDataURL('image/jpeg',.88);mostrarImagem();cropModal.classList.remove('show');mensagem.textContent='Enquadramento aplicado! Toque em Salvar perfil para guardar.';});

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
    rcpv_pais: campos.pais.value.trim(),
    rcpv_bio: campos.bio.value.trim(),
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

  atualizarCartaoJogador(perfil);
  atualizarAtalhoJogador({ user: { ...user, user_metadata: perfil } });
  mensagem.textContent = 'Perfil salvo com sucesso!';
  perfilModal.classList.remove('show');
  perfilModal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('perfil-aberto');
});

 
// PAINEL ADMINISTRATIVO — cargos validados no Supabase
let papelAdministrativo = null;
let painelAdminModal = null;
function prepararPainelAdmin(){
  const menu=document.getElementById('accountMenu');
  if(!menu)return;
  const button=document.getElementById('openAdminPanel');
  if(!button)return;
  if(button.dataset.adminHandler==='ready')return;
  button.dataset.adminHandler='ready';
  button.addEventListener('click',async()=>{
    menu.hidden=true;
    await abrirPainelAdmin();
  });
}
function prepararJanelaAdmin(){
  if(painelAdminModal)return;
  const style=document.createElement('style');
  style.textContent=`.admin-modal{position:fixed;inset:0;z-index:180;display:none;align-items:center;justify-content:center;padding:14px;background:#020503ed;backdrop-filter:blur(10px)}.admin-modal.show{display:flex}.admin-dialog{width:min(100%,720px);max-height:94dvh;overflow:auto;background:#101812;border:1px solid #48644c;padding:22px}.admin-head{display:flex;align-items:center;justify-content:space-between;gap:12px}.admin-head h2{font-family:var(--display);font-size:36px;margin:0}.admin-sub{font-size:11px;line-height:1.7;color:#a5b1a7}.admin-role{display:inline-block;padding:7px 10px;border:1px solid #55785a;color:#a5d2aa;font-size:9px;font-weight:900;letter-spacing:1px}.admin-list{width:100%;border-collapse:collapse;margin:16px 0}.admin-list th,.admin-list td{padding:11px 8px;border-bottom:1px solid #2d4031;text-align:left;font-size:10px;overflow-wrap:anywhere}.admin-list th{color:#8fc197;font-size:8px;letter-spacing:1px}.admin-form{padding:16px;background:#0b130d;border:1px solid #304635;margin-top:16px}.admin-form label{display:block;margin:10px 0 6px;color:#c4d0c6;font-size:10px}.admin-form input{width:100%;padding:11px;background:#080e0a;border:1px solid #3b513e;color:#fff}.admin-form button,.admin-remove{padding:9px 12px;background:#263b2b;border:1px solid #54765a;color:#fff;font-size:10px;font-weight:800}.admin-remove{background:#351b1d;border-color:#8b4848}.admin-status{min-height:18px;color:#d9b76b;font-size:10px;line-height:1.6}.admin-close{width:38px;height:38px;background:#1e2d22;border:1px solid #4b654f;color:white;font-size:24px}.admin-cms{margin:18px 0;padding:16px;background:#0b130d;border:1px solid #304635}.admin-cms-title{display:flex;align-items:center;justify-content:space-between;gap:12px}.admin-cms-title strong{font-size:14px;letter-spacing:1px}.admin-cms-title p,.cms-error{font-size:10px;color:#a5b1a7;line-height:1.6}.admin-cms button,.cms-save{padding:10px 13px;background:#263b2b;border:1px solid #54765a;color:#fff;font-size:10px;font-weight:800}.cms-label,.cms-field{display:block;margin:14px 0 6px;color:#c4d0c6;font-size:10px}.admin-cms select,.cms-field textarea{display:block;width:100%;margin-top:6px;padding:11px;background:#080e0a;border:1px solid #3b513e;color:#fff;font:inherit}.cms-field textarea{min-height:58px;resize:vertical}.cms-thumb{display:block;width:100%;max-height:150px;object-fit:contain;object-position:left;margin:8px 0;background:#080e0a}.cms-field input[type=file]{display:block;width:100%;margin-top:8px;color:#c4d0c6;font-size:10px}.cms-save{width:100%;margin-top:16px;background:#315c38}.cms-save:disabled{opacity:.5}.admin-cms #cmsStatus{font-size:10px;color:#d9b76b;min-height:16px}`;
  document.head.appendChild(style);
  const modal=document.createElement('div');modal.className='admin-modal';modal.id='adminPanelModal';
  modal.innerHTML=`<section class="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="adminPanelTitle"><div class="admin-head"><div><p class="eyebrow">RCPV 7 RISING / CONTROLE DE ACESSO</p><h2 id="adminPanelTitle">Painel administrativo</h2></div><button class="admin-close" id="closeAdminPanel" type="button" aria-label="Fechar">×</button></div><p class="admin-sub">Área restrita. As permissões são conferidas pelo Supabase.</p><span class="admin-role" id="adminCurrentRole">VERIFICANDO ACESSO...</span><div id="adminCmsArea"></div><div id="adminListArea"></div><div id="adminFormArea"></div><p class="admin-status" id="adminPanelStatus" role="status"></p></section>`;
  document.body.appendChild(modal);painelAdminModal=modal;
  modal.querySelector('#closeAdminPanel').addEventListener('click',()=>modal.classList.remove('show'));
  modal.addEventListener('click',e=>{if(e.target===modal)modal.classList.remove('show');});
}
async function consultarPapelAdmin(){
  const {data:{user},error:userError}=await supabase.auth.getUser();
  if(userError||!user)return null;
  // O dono principal tem identificação fixa; isso garante que o atalho apareça
  // mesmo se a chamada RPC estiver temporariamente indisponível. As operações
  // continuam protegidas pelas políticas RLS do Supabase.
  if(user.id==='4910ff91-e527-422e-a7ac-4ae2a0d057c1') return 'owner';
  const {data,error}=await supabase.rpc('current_admin_role');
  if(error){console.error('Falha ao verificar cargo administrativo:',error);return null;}
  return data==='owner'||data==='admin'?data:null;
}
async function atualizarAcessoAdmin(){
  prepararPainelAdmin();
  papelAdministrativo=await consultarPapelAdmin();
  // O atalho permanece no menu; o painel valida o cargo antes de liberar qualquer ação.
  return papelAdministrativo;
}
async function carregarListaAdmins(){
  const area=document.getElementById('adminListArea');if(!area)return;
  area.textContent='Carregando administradores...';
  const {data,error}=await supabase.from('admins').select('user_id,email,role,created_at').order('created_at',{ascending:true});
  if(error){area.textContent='Não foi possível carregar: '+error.message;return;}
  const escapeHtml=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const body=(data||[]).map(x=>'<tr><td>'+escapeHtml(x.email)+'</td><td>'+(x.role==='owner'?'OWNER':'ADMIN')+'</td><td>'+(x.role==='admin'&&papelAdministrativo==='owner'?'<button class="admin-remove" type="button" data-remove-admin="'+x.user_id+'">Remover</button>':'—')+'</td></tr>').join('')||'<tr><td colspan="3">Nenhum administrador cadastrado.</td></tr>'; area.innerHTML='<table class="admin-list"><thead><tr><th>CONTA</th><th>CARGO</th><th>AÇÃO</th></tr></thead><tbody>'+body+'</tbody></table>';
  area.querySelectorAll('[data-remove-admin]').forEach(button=>button.addEventListener('click',async()=>{
    if(papelAdministrativo!=='owner'||!confirm('Remover este administrador?'))return;
    const {error:err}=await supabase.from('admins').delete().eq('user_id',button.dataset.removeAdmin).eq('role','admin');
    document.getElementById('adminPanelStatus').textContent=err?'Erro ao remover: '+err.message:'Administrador removido.';
    if(!err)await carregarListaAdmins();
  }));
}

const RCPV_CMS_KEY='main';
let rcpvCmsData={};
let rcpvCmsTargets=[];
const rcpvCmsSections=[
  ['inicio','Página inicial'],['apresentacao','Apresentação'],['funcionamento','Como funciona'],
  ['organizacao','Organização'],['participantes','Participantes'],['depoimentos','Depoimentos'],
  ['confianca','Transparência'],['campeonatos','Campeonatos'],['jogos','Jogos'],
  ['classificacao','Classificação'],['noticias','Notícias'],['comunidade','Comunidade'],['hall','Hall da Fama']
];
function coletarAlvosCms(){
  rcpvCmsTargets=[];
  document.querySelectorAll('main section[data-page]').forEach(section=>{
    const sectionKey=section.dataset.page||section.id||'pagina';
    let index=0;
    section.querySelectorAll('h1,h2,h3,p,span,b,strong,small,a,button').forEach(el=>{
      if(el.children.length||!el.textContent.trim()||el.closest('.account-menu,.admin-modal,.modal,.crop-modal'))return;
      if(el.matches('script,style'))return;
      const key='text:'+sectionKey+':'+(index++);
      el.dataset.cmsKey=key;
      rcpvCmsTargets.push({key,type:'text',element:el,label:sectionKey+' / '+el.tagName.toLowerCase(),value:el.textContent.trim()});
    });
    let imageIndex=0;
    section.querySelectorAll('img').forEach(el=>{
      const key='image:'+sectionKey+':'+(imageIndex++);
      el.dataset.cmsImage=key;
      rcpvCmsTargets.push({key,type:'image',element:el,label:sectionKey+' / imagem '+imageIndex,value:el.currentSrc||el.src||''});
    });
    const backgroundKey='background:'+sectionKey;
    rcpvCmsTargets.push({key:backgroundKey,type:'background',element:section,label:sectionKey+' / imagem de fundo da página',value:''});
  });
}
async function carregarConteudoCms(){
  const {data,error}=await supabase.from('site_content').select('content_value').eq('content_key',RCPV_CMS_KEY).maybeSingle();
  if(error)throw error;
  rcpvCmsData=data?.content_value&&typeof data.content_value==='object'?data.content_value:{};
  aplicarConteudoCms();
}
function aplicarConteudoCms(){
  coletarAlvosCms();
  rcpvCmsTargets.forEach(target=>{
    const value=rcpvCmsData[target.key];
    if(typeof value!=='string'||!value)return;
    if(target.type==='text')target.element.textContent=value;
    else if(target.type==='background'){target.element.style.backgroundImage='linear-gradient(rgba(5,10,7,.78),rgba(5,10,7,.88)),url("'+value.replace(/["\\]/g,'')+'")';target.element.style.backgroundSize='cover';target.element.style.backgroundPosition='center';}
    else target.element.src=value;
  });
}
function renderizarEditorCms(){
  const area=document.getElementById('adminCmsArea');if(!area)return;
  coletarAlvosCms();
  area.innerHTML='<div class="admin-cms"><div class="admin-cms-title"><div><strong>EDITOR DO SITE</strong><p>Edite textos e troque imagens sem mexer no código.</p></div><button type="button" id="cmsReload">Recarregar conteúdo</button></div><label class="cms-label" for="cmsSection">Escolha a página</label><select id="cmsSection"></select><div id="cmsFields"></div><button type="button" id="cmsSave" class="cms-save">Salvar alterações no site</button><p id="cmsStatus" role="status"></p></div>';
  const select=area.querySelector('#cmsSection');
  select.innerHTML=rcpvCmsSections.map(([id,label])=>'<option value="'+id+'">'+label+'</option>').join('');
  const renderFields=()=>{
    const id=select.value;
    const fields=area.querySelector('#cmsFields');
    const targets=rcpvCmsTargets.filter(t=>t.key.split(':')[1]===id);
    fields.innerHTML=targets.length?targets.map((t,i)=>t.type==='text'
      ?'<label class="cms-field"><span>'+escapeCmsHtml(t.label)+'</span><textarea data-cms-input="'+escapeCmsHtml(t.key)+'" rows="2">'+escapeCmsHtml(rcpvCmsData[t.key]??t.value)+'</textarea></label>'
      :'<label class="cms-field"><span>'+escapeCmsHtml(t.label)+'</span>'+(rcpvCmsData[t.key]||t.value?'<img class="cms-thumb" src="'+escapeCmsHtml(rcpvCmsData[t.key]??t.value)+'" alt="">':'<span class="cms-no-image">Nenhuma imagem definida</span>')+'<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-cms-file="'+escapeCmsHtml(t.key)+'"></label>'
    ).join(''):'<p class="admin-sub">Nenhum texto ou imagem editável foi encontrado nesta página.</p>';
  };
  select.addEventListener('change',renderFields);
  area.querySelector('#cmsReload').addEventListener('click',async()=>{
    const status=area.querySelector('#cmsStatus');status.textContent='Buscando conteúdo salvo...';
    try{await carregarConteudoCms();renderFields();status.textContent='Conteúdo recarregado.';}catch(e){status.textContent='Erro ao carregar. Execute supabase/site_cms_setup.sql no Supabase. Detalhe: '+e.message;}
  });
  area.querySelector('#cmsSave').addEventListener('click',async()=>{
    const status=area.querySelector('#cmsStatus');const save=area.querySelector('#cmsSave');
    save.disabled=true;status.textContent='Salvando textos e enviando imagens...';
    try{
      const next={...rcpvCmsData};
      area.querySelectorAll('[data-cms-input]').forEach(input=>{next[input.dataset.cmsInput]=input.value;});
      const {data:{user}}=await supabase.auth.getUser();
      for(const fileInput of area.querySelectorAll('[data-cms-file]')){
        const file=fileInput.files?.[0];if(!file)continue;
        if(file.size>8*1024*1024)throw new Error('Cada imagem deve ter no máximo 8 MB.');
        const ext=(file.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg';
        const path='site/'+fileInput.dataset.cmsFile.replace(/[^a-zA-Z0-9_-]/g,'_')+'-'+Date.now()+'.'+ext;
        const {error:uploadError}=await supabase.storage.from('rcpv7-assets').upload(path,file,{upsert:true,contentType:file.type});
        if(uploadError)throw uploadError;
        const {data:publicData}=supabase.storage.from('rcpv7-assets').getPublicUrl(path);
        next[fileInput.dataset.cmsFile]=publicData.publicUrl;
      }
      const {error}=await supabase.from('site_content').upsert({content_key:RCPV_CMS_KEY,content_value:next,updated_at:new Date().toISOString(),updated_by:user?.id||null},{onConflict:'content_key'});
      if(error)throw error;
      rcpvCmsData=next;aplicarConteudoCms();renderFields();status.textContent='Alterações publicadas e salvas!';
    }catch(error){status.textContent='Não foi possível salvar: '+error.message+' — confira se executou supabase/site_cms_setup.sql.';}
    finally{save.disabled=false;}
  });
  renderFields();
}
function escapeCmsHtml(value){
  return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
async function iniciarCmsAdmin(){
  const area=document.getElementById('adminCmsArea');if(!area)return;
  area.innerHTML='<p class="admin-sub">Carregando editor de conteúdo...</p>';
  try{await carregarConteudoCms();renderizarEditorCms();}
  catch(error){area.innerHTML='<div class="admin-cms"><strong>EDITOR DE CONTEÚDO</strong><p>Falta preparar o banco de conteúdo e o armazenamento de imagens.</p><p>Abra o Supabase → SQL Editor e execute o arquivo <b>supabase/site_cms_setup.sql</b> do repositório.</p><p class="cms-error">'+escapeCmsHtml(error.message)+'</p></div>';}
}

async function abrirPainelAdmin(){
  prepararJanelaAdmin();painelAdminModal.classList.add('show');
  const status=document.getElementById('adminPanelStatus');status.textContent='Validando permissões...';
  const role=await atualizarAcessoAdmin();
  if(!role){status.textContent='Acesso negado.';painelAdminModal.classList.remove('show');return;}
  document.getElementById('adminCurrentRole').textContent=role==='owner'?'OWNER / DONO DO CAMPEONATO':'ADMINISTRADOR';
  await iniciarCmsAdmin();
  const formArea=document.getElementById('adminFormArea');
  formArea.innerHTML=role==='owner'?`<form class="admin-form" id="addAdminForm"><strong>Adicionar administrador</strong><label for="newAdminId">ID do usuário no Supabase</label><input id="newAdminId" required placeholder="UUID da conta"><label for="newAdminEmail">E-mail da conta</label><input id="newAdminEmail" type="email" required placeholder="email@exemplo.com"><button type="submit">Conceder acesso de admin</button></form>`:'<p class="admin-sub">A gestão de outros administradores é exclusiva do owner.</p>';
  if(role==='owner')document.getElementById('addAdminForm').addEventListener('submit',async event=>{
    event.preventDefault();const id=document.getElementById('newAdminId').value.trim(),email=document.getElementById('newAdminEmail').value.trim();
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)){status.textContent='Informe um UUID válido.';return;}const {data:{user:loggedUser}}=await supabase.auth.getUser();if(id===loggedUser?.id){status.textContent='Sua conta owner não pode ser alterada por este formulário.';return;}
    status.textContent='Adicionando administrador...';
    const {error}=await supabase.from('admins').upsert({user_id:id,email,role:'admin'},{onConflict:'user_id'});
    status.textContent=error?'Não foi possível adicionar: '+error.message:'Administrador adicionado com sucesso.';
    if(!error){event.target.reset();await carregarListaAdmins();}
  });
  status.textContent='';await carregarListaAdmins();
}
prepararPainelAdmin();
supabase.auth.onAuthStateChange(()=>{setTimeout(()=>atualizarAcessoAdmin(),0);});
atualizarAcessoAdmin();

// Conteúdo público: todos os visitantes recebem as últimas alterações salvas pelo painel.
carregarConteudoCms().catch(error=>console.warn('Conteúdo do site ainda não configurado:',error.message));

mostrarImagem();
