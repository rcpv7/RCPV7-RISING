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
  const user = session?.user || null;
  const meta = user?.user_metadata || {};
  if (botaoEntrar) botaoEntrar.hidden = true;
  if (accountAvatar) accountAvatar.hidden = false;
  if (accountAvatarInitial) {
    accountAvatarInitial.textContent = (meta.rcpv_apelido || meta.rcpv_nome || user?.email || 'R').trim().charAt(0).toUpperCase();
    accountAvatarInitial.hidden = true;
  }
  // O atalho circular usa sempre o mascote oficial; a foto pessoal continua no perfil do jogador.
  if (accountAvatarImage) {
    accountAvatarImage.onload = () => {
      accountAvatarImage.hidden = false;
      if (accountAvatarInitial) accountAvatarInitial.hidden = true;
    };
    accountAvatarImage.onerror = () => {
      accountAvatarImage.hidden = true;
      if (accountAvatarInitial) accountAvatarInitial.hidden = false;
    };
    accountAvatarImage.hidden = true;
    accountAvatarImage.src = obterArteMascoteRcpv();
    if (accountAvatarImage.complete && accountAvatarImage.naturalWidth > 0) {
      accountAvatarImage.hidden = false;
      if (accountAvatarInitial) accountAvatarInitial.hidden = true;
    }
  }
  if (accountAvatar) accountAvatar.setAttribute('aria-label', user ? (hasSavedProfile(meta) ? 'Editar perfil do jogador' : 'Criar perfil do jogador') : 'Abrir menu da comunidade');
}
async function atualizarEstadoLogin() {
  const { data: { session } } = await supabase.auth.getSession();
  if (botaoEntrar) botaoEntrar.hidden = true;
  atualizarAtalhoJogador(session);
}

const accountMenu = document.getElementById('accountMenu');
function fecharMenuJogador() {
  if (!accountMenu) return;
  accountMenu.hidden = true;
  accountMenu.dataset.open = 'false';
  accountMenu.setAttribute('aria-hidden','true');
  accountAvatar?.setAttribute('aria-expanded','false');
}
function abrirOuFecharMenuJogador(event) {
  if (!accountMenu || !accountAvatar) return;
  event.preventDefault();
  event.stopPropagation();
  const abrir = accountMenu.hidden || accountMenu.dataset.open !== 'true';
  accountMenu.hidden = !abrir;
  accountMenu.dataset.open = String(abrir);
  accountMenu.setAttribute('aria-hidden',String(!abrir));
  accountAvatar.setAttribute('aria-expanded',String(abrir));
  if (abrir) atualizarAcessoAdmin().catch(error => console.error('Erro ao atualizar acesso admin:', error));
}
accountMenu?.setAttribute('aria-hidden','true');
accountAvatar?.addEventListener('click', abrirOuFecharMenuJogador);
accountMenu?.addEventListener('click', event => event.stopPropagation());
document.addEventListener('click', event => {
  if (!event.target.closest?.('.header-account')) fecharMenuJogador();
}, true);

const paginasRcpv = new Set(['inicio','campeonatos','jogos','classificacao','noticias','comunidade','hall','depoimentos','participantes','confianca','editor']);
function navegarParaPagina(page, atualizarEndereco = true) {
  const selecionada = paginasRcpv.has(page) ? page : 'inicio';
  document.querySelectorAll('main .app-page').forEach(section => {
    const destinos = (section.dataset.page || '').trim().split(/\s+/).filter(Boolean);
    const ativa = destinos.includes(selecionada);
    section.hidden = !ativa;
    section.classList.toggle('page-active', ativa);
    section.setAttribute('aria-hidden',String(!ativa));
  });
  document.querySelectorAll('.site-navigation [data-page-link]').forEach(link => {
    if (link.dataset.pageLink === selecionada) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  fecharMenuJogador();
  if (atualizarEndereco && location.hash !== '#' + selecionada) history.pushState({page:selecionada},'', '#' + selecionada);
  window.scrollTo({top:0,behavior:'smooth'});
  document.dispatchEvent(new CustomEvent('rcpv:pagechange',{detail:{page:selecionada}}));
  return selecionada;
}
window.navegarParaPagina = navegarParaPagina;
document.addEventListener('click', event => {
  const link = event.target.closest?.('[data-page-link]');
  if (!link) return;
  event.preventDefault();
  navegarParaPagina(link.dataset.pageLink);
}, true);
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
  const hash = location.hash.replace(/^#/, '');
  const tournamentRoutes = new Set([
    'camp_visao_geral','camp_classificacao','camp_jogos','camp_mata_mata',
    'camp_estatisticas','camp_equipes','camp_regulamento','camp_admin',
    'classificacao','mata_mata','estatisticas','equipes','regulamento','admin'
  ]);
  const page = tournamentRoutes.has(hash) ? 'campeonatos' : (hash || 'inicio');
  navegarParaPagina(page, false);
}
window.addEventListener('hashchange', abrirPaginaAtual);
window.addEventListener('popstate', abrirPaginaAtual);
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
function sincronizarPreviaEquipe(){
  const rail=document.getElementById('homeTeamPreview');
  const cards=[...document.querySelectorAll('#organizacao .person-card')];
  if(!rail||!cards.length)return;
  rail.replaceChildren();
  cards.forEach((source,index)=>{
    const card=document.createElement('article');
    card.className='home-preview-card home-team-profile';
    const role=source.querySelector('small')?.textContent?.trim()||'EQUIPE RCPV7';
    const image=source.querySelector('.person-photo-image');
    const name=source.querySelector('h3')?.textContent?.trim()||'Integrante da equipe';
    const description=source.querySelector('p')?.textContent?.trim()||'Equipe responsável pela organização do campeonato.';
    const tag=document.createElement('span');tag.textContent=String(index+1).padStart(2,'0')+' / '+role;
    const photo=document.createElement('div');photo.className='home-team-profile-photo';
    if(image?.getAttribute('src')){
      const img=document.createElement('img');img.src=image.getAttribute('src');img.alt='Foto de '+name;photo.appendChild(img);
    }else{photo.textContent='R7';}
    const title=document.createElement('h3');title.textContent=name;
    const bio=document.createElement('p');bio.textContent=description;
    card.append(tag,photo,title,bio);rail.appendChild(card);
  });
}
function aplicarFotoFundadorInicio(perfil = {}, fotoLocal = '') {
  const fotoPerfilPublica = perfil.rcpv_foto_url || '';
  const fotoCms = rcpvCmsData?.['image:organizacao:0'] || '';
  const foto = fotoCms || fotoPerfilPublica || fotoLocal || '';
  const founderCard = document.querySelector('#organizacao .person-card');
  const founderImage = founderCard?.querySelector('.person-photo-image');
  const founderPlaceholder = founderCard?.querySelector('.person-photo-add');
  const homeImage = document.getElementById('homeFounderPhoto');
  const homePlaceholder = document.getElementById('homeFounderPhotoPlaceholder');
  const nome = perfil.rcpv_nome || perfil.rcpv_apelido || '';
  if (nome && founderCard?.querySelector('h3')) founderCard.querySelector('h3').textContent = nome;
  [founderImage, homeImage].forEach(img => {
    if (!img) return;
    if (foto) {
      img.onload = () => { img.hidden = false; };
      img.onerror = () => { img.hidden = true; };
      img.src = foto;
      if (img.complete && img.naturalWidth > 0) img.hidden = false;
    } else {
      img.removeAttribute('src');
      img.hidden = true;
    }
  });
  if (founderPlaceholder) founderPlaceholder.hidden = Boolean(foto);
  if (homePlaceholder) homePlaceholder.hidden = Boolean(foto);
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
    imagemPerfil = perfil.rcpv_foto_url || localStorage.getItem(chaveFoto()) || '';
  } catch (erro) {
    imagemPerfil = '';
  }

  mostrarImagem();
  atualizarCartaoJogador(perfil);
  atualizarAtalhoJogador({ user });
  aplicarFotoFundadorInicio(perfil, imagemPerfil);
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
  if (event.target === perfilModal) { perfilModal.classList.remove('show'); perfilModal.setAttribute('aria-hidden','true'); document.body.classList.remove('perfil-aberto'); }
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

  let fotoPublica = user.user_metadata?.rcpv_foto_url || '';
  if (imagemPerfil) {
    try {
      const response = await fetch(imagemPerfil);
      const fotoBlob = await response.blob();
      const caminhoFoto = 'profiles/' + user.id + '/perfil.jpg';
      const { error: uploadError } = await supabase.storage.from('rcpv7-assets').upload(caminhoFoto, fotoBlob, { upsert: true, contentType: 'image/jpeg', cacheControl: '3600' });
      if (uploadError) throw uploadError;
      fotoPublica = supabase.storage.from('rcpv7-assets').getPublicUrl(caminhoFoto).data.publicUrl;
    } catch (erroFoto) {
      mensagem.textContent = 'Não foi possível publicar sua foto: ' + erroFoto.message + '. Confira o armazenamento de imagens no Supabase.';
      return;
    }
  } else {
    fotoPublica = '';
  }
  const perfilCompleto = { ...perfil, rcpv_foto_url: fotoPublica };
  const { error } = await supabase.auth.updateUser({ data: perfilCompleto });
  if (error) {
    mensagem.textContent = 'Erro ao salvar: ' + error.message;
    return;
  }

  try {
    if (imagemPerfil) localStorage.setItem('rcpv7_foto_' + user.id, imagemPerfil);
    else localStorage.removeItem('rcpv7_foto_' + user.id);
  } catch (erro) {
    mensagem.textContent = 'Perfil salvo, mas não foi possível guardar uma cópia local da foto.';
  }

  atualizarCartaoJogador(perfilCompleto);
  atualizarAtalhoJogador({ user: { ...user, user_metadata: perfilCompleto } });
  aplicarFotoFundadorInicio(perfilCompleto, imagemPerfil);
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
  style.textContent=`.admin-modal{position:fixed;inset:0;z-index:180;display:none;align-items:center;justify-content:center;padding:14px;background:#020503ed;backdrop-filter:blur(10px)}.admin-modal.show{display:flex}.admin-dialog{width:min(100%,720px);max-height:94dvh;overflow:auto;background:#101812;border:1px solid #48644c;padding:22px}.admin-head{display:flex;align-items:center;justify-content:space-between;gap:12px}.admin-head h2{font-family:var(--display);font-size:36px;margin:0}.admin-sub{font-size:11px;line-height:1.7;color:#a5b1a7}.admin-role{display:inline-block;padding:7px 10px;border:1px solid #55785a;color:#a5d2aa;font-size:9px;font-weight:900;letter-spacing:1px}.admin-list{width:100%;border-collapse:collapse;margin:16px 0}.admin-list th,.admin-list td{padding:11px 8px;border-bottom:1px solid #2d4031;text-align:left;font-size:10px;overflow-wrap:anywhere}.admin-list th{color:#8fc197;font-size:8px;letter-spacing:1px}.admin-form{padding:16px;background:#0b130d;border:1px solid #304635;margin-top:16px}.admin-form label{display:block;margin:10px 0 6px;color:#c4d0c6;font-size:10px}.admin-form input{width:100%;padding:11px;background:#080e0a;border:1px solid #3b513e;color:#fff}.admin-form button,.admin-remove{padding:9px 12px;background:#263b2b;border:1px solid #54765a;color:#fff;font-size:10px;font-weight:800}.admin-remove{background:#351b1d;border-color:#8b4848}.admin-status{min-height:18px;color:#d9b76b;font-size:10px;line-height:1.6}.admin-close{width:38px;height:38px;background:#1e2d22;border:1px solid #4b654f;color:white;font-size:24px}.admin-cms{margin:18px 0;padding:16px;background:#0b130d;border:1px solid #304635}.admin-cms-title{display:flex;align-items:center;justify-content:space-between;gap:12px}.admin-cms-title strong{font-size:14px;letter-spacing:1px}.admin-cms-title p,.cms-error{font-size:10px;color:#a5b1a7;line-height:1.6}.admin-cms button,.cms-save{padding:10px 13px;background:#263b2b;border:1px solid #54765a;color:#fff;font-size:10px;font-weight:800}.cms-label,.cms-field{display:block;margin:14px 0 6px;color:#c4d0c6;font-size:10px}.admin-cms select,.cms-field textarea{display:block;width:100%;margin-top:6px;padding:11px;background:#080e0a;border:1px solid #3b513e;color:#fff;font:inherit}.cms-field textarea{min-height:58px;resize:vertical}.cms-thumb{display:block;width:100%;max-height:150px;object-fit:contain;object-position:left;margin:8px 0;background:#080e0a}.cms-field input[type=file]{display:block;width:100%;margin-top:8px;color:#c4d0c6;font-size:10px}.cms-save{width:100%;margin-top:16px;background:#315c38}.cms-save:disabled{opacity:.5} .admin-cms #cmsStatus{font-size:10px;color:#d9b76b;min-height:16px}.record-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 0;border-bottom:1px solid #304635}.record-row b,.record-row small{display:block}.record-row small{font-size:10px;color:#a5b1a7;margin-top:4px}.record-row button{margin-left:5px}.admin-cms #recordForm{padding:12px 0;border-bottom:1px solid #304635}.admin-cms #recordForm h3{font-size:14px}.admin-cms #recordCancel{margin-top:8px}`;
  document.head.appendChild(style);
  const modal=document.createElement('div');modal.className='admin-modal';modal.id='adminPanelModal';
  modal.innerHTML=`<section class="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="adminPanelTitle"><div class="admin-head"><div><p class="eyebrow">RCPV7 RISING / COMPETIÇÕES</p><h2 id="adminPanelTitle">Gestão de competições</h2></div><button class="admin-close" id="closeAdminPanel" type="button" aria-label="Fechar">×</button></div><p class="admin-sub">Área restrita. As permissões são conferidas pelo Supabase.</p><span class="admin-role" id="adminCurrentRole">VERIFICANDO ACESSO...</span><div id="adminCmsArea"></div><div id="adminDataArea"></div><div id="adminListArea"></div><div id="adminFormArea"></div><p class="admin-status" id="adminPanelStatus" role="status"></p></section>`;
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
  return ['owner','admin','moderator','moderador'].includes(String(data||'').toLowerCase())?String(data).toLowerCase():null;
}
async function atualizarAcessoAdmin(){
  prepararPainelAdmin();

// Atualização em tempo real dos dados públicos após alterações no painel.
let rcpvRealtimeChannel=null;
function iniciarAtualizacaoTempoRealRcpv(){
  if(rcpvRealtimeChannel)return;
  rcpvRealtimeChannel=supabase.channel('rcpv7-site-records-live')
    .on('postgres_changes',{event:'*',schema:'public',table:'site_records'},()=>{
      renderizarDadosPublicosRcpv().catch(error=>console.warn('Atualização pública:',error.message));
    }).subscribe();
}

  papelAdministrativo=await consultarPapelAdmin();
  const adminButton=document.getElementById('openAdminPanel');
  if(adminButton)adminButton.hidden=!papelAdministrativo;
  // O atalho permanece no menu apenas para cargos autorizados; as operações seguem protegidas pelo Supabase.
  return papelAdministrativo;
}
async function carregarListaAdmins(){
  const area=document.getElementById('adminListArea');if(!area)return;
  area.textContent='Carregando administradores...';
  const {data,error}=await supabase.from('admins').select('user_id,email,role,created_at').order('created_at',{ascending:true});
  if(error){area.textContent='Não foi possível carregar: '+error.message;return;}
  const escapeHtml=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const body=(data||[]).map(x=>'<tr><td>'+escapeHtml(x.email)+'</td><td>'+(x.role==='owner'?'OWNER':x.role==='moderator'?'MODERADOR':'ADMIN')+'</td><td>'+(x.role==='admin'&&papelAdministrativo==='owner'?'<button class="admin-remove" type="button" data-remove-admin="'+x.user_id+'">Remover</button>':'—')+'</td></tr>').join('')||'<tr><td colspan="3">Nenhum administrador cadastrado.</td></tr>'; area.innerHTML='<table class="admin-list"><thead><tr><th>CONTA</th><th>CARGO</th><th>AÇÃO</th></tr></thead><tbody>'+body+'</tbody></table>';
  area.querySelectorAll('[data-remove-admin]').forEach(button=>button.addEventListener('click',async()=>{
    if(papelAdministrativo!=='owner'||!confirm('Remover este administrador?'))return;
    const {error:err}=await supabase.from('admins').delete().eq('user_id',button.dataset.removeAdmin).eq('role','admin');
    document.getElementById('adminPanelStatus').textContent=err?'Erro ao remover: '+err.message:'Administrador removido.';
    if(!err)await carregarListaAdmins();
  }));
}

function obterArteMascoteRcpv(){
  const cms=window.rcpvCmsData||rcpvCmsData||{};
  const candidates=Object.entries(cms)
    .filter(([key,value])=>/^image:inicio:\\d+$/.test(key)&&typeof value==='string'&&value.trim())
    .sort((a,b)=>Number(a[0].split(':').pop())-Number(b[0].split(':').pop()));
  return candidates[0]?.[1]||'./assets/rcpv7-eagle-header.jpg';
}
function aplicarArteBoasVindasRcpv(){
  const artwork=document.getElementById('rcpvWelcomeArtwork');
  if(!artwork)return;
  const saved=obterArteMascoteRcpv();
  artwork.onload=()=>{artwork.dataset.loaded='true';};
  artwork.onerror=()=>{artwork.src='./assets/rcpv7-eagle-header.jpg';};
  artwork.src=saved;
  if(accountAvatarImage && saved) {
    accountAvatarImage.src=saved;
    accountAvatarImage.hidden=false;
    if(accountAvatarInitial)accountAvatarInitial.hidden=true;
  }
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
    section.querySelectorAll('h1,h2,h3,p,span,b,strong,small,a,button,td,th,li,label').forEach(el=>{
      const heading=el.matches('h1,h2,h3');
      // Evita editar pais com filhos: textContent apagaria spans, ícones e estilos internos.
      if(el.children.length||(!heading&&el.closest('h1,h2,h3'))||!el.textContent.trim()||el.closest('.account-menu,.admin-modal,.modal,.crop-modal,.inline-tab-editor'))return;
      if(el.matches('script,style'))return;
      const key='text:'+sectionKey+':'+(index++);
      el.dataset.cmsKey=key;
      rcpvCmsTargets.push({key,type:'text',element:el,label:sectionKey+' / '+el.tagName.toLowerCase(),value:el.textContent.trim()});
    });
    let layoutIndex=0;
    section.querySelectorAll('h1,h2,h3,p,span,b,strong,small,a,button,td,th,li,label,article,div,img,figure,ul,ol').forEach(el=>{
      if(el.closest('.inline-tab-editor,.inline-edit-trigger,.account-menu,.admin-modal,.modal,.crop-modal'))return;
      if(!el.getBoundingClientRect().width&&!el.getBoundingClientRect().height)return;
      const key='layout:'+sectionKey+':'+(layoutIndex++);
      el.dataset.cmsLayout=key;
      rcpvCmsTargets.push({key,type:'layout',element:el,label:sectionKey+' / '+el.tagName.toLowerCase(),value:''});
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
  aplicarArteBoasVindasRcpv();
  aplicarConteudoCms();
  sincronizarPreviaEquipe();
}
function aplicarLayoutCms(target){
 const v=rcpvCmsData['layout:'+target.key]||rcpvCmsData[target.key];
 if(!v||typeof v!=='object')return;
 const el=target.element;
 if(Number.isFinite(v.x)||Number.isFinite(v.y))el.style.position=v.position||'relative';
 if(Number.isFinite(v.x))el.style.left=v.x+'px';
 if(Number.isFinite(v.y))el.style.top=v.y+'px';
 if(Number.isFinite(v.width)&&v.width>0)el.style.width=v.width+'px';
 if(Number.isFinite(v.height)&&v.height>0)el.style.height=v.height+'px';
 if(Number.isFinite(v.fontSize)&&v.fontSize>0)el.style.fontSize=v.fontSize+'px';
 if(Number.isFinite(v.scale)&&v.scale>0)el.style.scale=String(v.scale);
 ['color','backgroundColor','fontFamily','fontWeight','textDecoration','fontStyle','textAlign','borderRadius','padding','border','opacity'].forEach(k=>{if(v[k]!==undefined&&v[k]!==null)el.style[k]=String(v[k]);});
 if(v.position)el.style.position=v.position;
}
function renderizarBlocosCustomizadosCms(){
 Object.keys(rcpvCmsData||{}).filter(key=>key.startsWith('custom-blocks:')).forEach(key=>{
  const page=key.slice('custom-blocks:'.length);
  const section=document.querySelector('main section[data-page="'+page+'"]');
  if(section&&!section.querySelector('[data-custom-cms-host="'+page+'"]')){
   const host=document.createElement('div');host.className='rcpv-custom-content';host.dataset.customCmsHost=page;section.appendChild(host);
  }
 });
 document.querySelectorAll('[data-custom-cms-host]').forEach(host=>{
  const page=host.dataset.customCmsHost;
  const blocks=rcpvCmsData['custom-blocks:'+page];
  if(!Array.isArray(blocks))return;
  host.replaceChildren();
  blocks.forEach(item=>{
   const type=item.type||'text';
   if(type==='divider'){const line=document.createElement('div');line.className='rcpv-added-divider';line.dataset.customBlock='divider';host.appendChild(line);return;}
   const block=document.createElement(type==='card'?'article':'div');
   block.className='rcpv-added-block rcpv-added-'+type;block.dataset.customBlock=type;
   const children=Array.isArray(item.html)?item.html:[];
   if(children.length)children.forEach(child=>{
    const tag=['h3','p','blockquote','span'].includes(child.tag)?child.tag:'p';
    const el=document.createElement(tag);el.textContent=child.text||'';block.appendChild(el);
   });
   else {const el=document.createElement(type==='quote'?'blockquote':'p');el.textContent=item.text||'';block.appendChild(el);}
   host.appendChild(block);
  });
 });
}

function aplicarConteudoCms(){
  renderizarBlocosCustomizadosCms();
  coletarAlvosCms();
  rcpvCmsTargets.forEach(target=>{
    // Cards da navegação principal mantêm os títulos oficiais do HTML.
    // Isso evita que chaves antigas do CMS, deslocadas após mudanças de estrutura, troquem seus nomes.
    if(target.type==='text' && target.element.closest('.rcpv-section-card'))return;
    if(target.type==='layout')aplicarLayoutCms(target);
    const value=rcpvCmsData[target.key];
    if(target.type==='image'&&target.element.classList.contains('person-photo-image')){
      const view=String(rcpvCmsData['photo-view:'+target.key]||'50,50,100').split(',').map(Number);
      const x=Math.max(0,Math.min(100,view[0]||50)),y=Math.max(0,Math.min(100,view[1]||50)),zoom=Math.max(100,Math.min(180,view[2]||100));
      target.element.style.objectPosition=x+'% '+y+'%';
      target.element.style.transform='scale('+(zoom/100)+')';
    }
    if(typeof value!=='string'||!value)return;
    if(target.type==='text')target.element.textContent=value;
    else if(target.type==='background'){
      // Fundos antigos de bancos externos não devem cobrir o fundo oficial do RCPV7.
      // O valor permanece salvo no CMS para que o administrador possa substituí-lo pelo editor.
      const legacyStock=/unsplash|pexels/i.test(value);
      if(legacyStock){
        target.element.style.removeProperty('background-image');
        target.element.style.removeProperty('background-size');
        target.element.style.removeProperty('background-position');
      }else{
        target.element.style.backgroundImage='linear-gradient(rgba(5,10,7,.58),rgba(5,10,7,.72)),url("'+value.replace(/["\\]/g,'')+'")';
        target.element.style.backgroundSize='cover';
        target.element.style.backgroundPosition='center';
      }
    }
    else {
      target.element.src=value;
      target.element.hidden=false;
      const placeholder=target.element.parentElement?.querySelector('.person-photo-add');
      if(placeholder)placeholder.hidden=true;
    }
  });
}

let rcpvInlineEditingSection=null;
const rcpvRoleCanEdit=role=>['owner','admin'].includes(String(role||'').toLowerCase());
let rcpvEditButtonRefreshToken=0;
async function ativarEdicaoNasAbas(){
 const refreshToken=++rcpvEditButtonRefreshToken;
 document.querySelectorAll('.inline-edit-trigger').forEach(button=>button.remove());
 const role=await consultarPapelAdmin().catch(()=>null);
 if(refreshToken!==rcpvEditButtonRefreshToken)return;
 const allowed=rcpvRoleCanEdit(role);
 const item=document.getElementById('openVisualEditor');
 if(item)item.hidden=!allowed;
 if(!allowed)return;
 const currentPage=(location.hash||'#inicio').slice(1)||'inicio';
 const sections=[...document.querySelectorAll('main section.app-page[data-page]')];
 const activeSection=sections.find(section=>
  (section.dataset.page||'').trim().split(/\s+/).includes(currentPage)&&!section.hidden
 )||sections.find(section=>
  (section.dataset.page||'').trim().split(/\s+/).includes(currentPage)
 );
 if(!activeSection)return;
 const trigger=document.createElement('button');
 trigger.type='button';
 trigger.className='inline-edit-trigger';
 trigger.textContent='✎ Editar esta página';
 trigger.setAttribute('aria-label','Editar conteúdo desta página');
 trigger.addEventListener('click',async()=>{
  if(trigger.dataset.opening==='true')return;
  trigger.dataset.opening='true';
  const freshRole=await consultarPapelAdmin().catch(()=>null);
  if(!rcpvRoleCanEdit(freshRole)){trigger.remove();alert('Apenas o proprietário e administradores autorizados podem editar.');return;}
  try{await abrirEdicaoInline(activeSection);}
  catch(error){console.error('Falha ao abrir editor da página:',error);alert('Não foi possível abrir o editor: '+error.message);}
  finally{trigger.dataset.opening='false';}
 });
 activeSection.prepend(trigger);
}
document.addEventListener('rcpv:pagechange',()=>{ativarEdicaoNasAbas();});
let rcpvEditorPlaceholder=null;
function fecharEdicaoInline(){
 if(!rcpvInlineEditingSection)return;
 rcpvInlineEditingSection.querySelectorAll('[data-inline-editable]').forEach(el=>{el.removeAttribute('contenteditable');el.removeAttribute('data-inline-editable');el.classList.remove('inline-editing-field');});
 rcpvInlineEditingSection.querySelectorAll('[data-inline-image-input]').forEach(el=>el.remove());
 rcpvInlineEditingSection.querySelectorAll('.inline-editing-image').forEach(el=>el.classList.remove('inline-editing-image'));
 document.querySelector('.inline-tab-editor')?.remove();
 if(rcpvEditorPlaceholder&&rcpvEditorPlaceholder.parentNode){rcpvEditorPlaceholder.parentNode.insertBefore(rcpvInlineEditingSection,rcpvEditorPlaceholder);rcpvInlineEditingSection.hidden=rcpvInlineEditingSection.dataset.editorWasHidden==='true';delete rcpvInlineEditingSection.dataset.editorWasHidden;rcpvEditorPlaceholder.remove();}
 rcpvEditorPlaceholder=null;rcpvInlineEditingSection=null;
}

async function abrirEdicaoInline(section){
 const role=await consultarPapelAdmin().catch(()=>null);
 if(!rcpvRoleCanEdit(role)){alert('Apenas o proprietário e administradores autorizados podem editar o conteúdo.');return;}
 if(rcpvInlineEditingSection)fecharEdicaoInline();
 await carregarConteudoCms().catch(()=>{});
 coletarAlvosCms();
 rcpvInlineEditingSection=section;
 const targets=rcpvCmsTargets.filter(t=>section.contains(t.element));
 targets.forEach(t=>{
  if(t.type==='text'){
   t.element.setAttribute('contenteditable','true');
   t.element.dataset.inlineEditable='true';
   t.element.classList.add('inline-editing-field');
  }else if(t.type==='image'){
   t.element.classList.add('inline-editing-image');
  }
 });
 const customHost=section.querySelector('[data-custom-cms-host="'+(section.dataset.page||section.id)+'"]')||(()=>{
  const host=document.createElement('div');host.className='rcpv-custom-content';host.dataset.customCmsHost=section.dataset.page||section.id||'pagina';section.appendChild(host);return host;
 })();
 customHost.querySelectorAll('[data-custom-block]').forEach(block=>{
  block.querySelectorAll('h3,p,blockquote,div[contenteditable]').forEach(el=>el.setAttribute('contenteditable','true'));
 });
 const imageTargets=targets.filter(t=>t.type==='image');
 const imageInputs=imageTargets.map((t,i)=>{
  const isPerson=t.element.classList.contains('person-photo-image');
  const view=String(rcpvCmsData['photo-view:'+t.key]||'50,50,100').split(',');
  const controls=isPerson?'<div class="photo-adjust-controls" data-photo-controls="'+escapeCmsHtml(t.key)+'"><label>Horizontal <input type="range" min="0" max="100" value="'+(Number(view[0])||50)+'" data-photo-axis="x"></label><label>Vertical <input type="range" min="0" max="100" value="'+(Number(view[1])||50)+'" data-photo-axis="y"></label><label>Zoom interno <input type="range" min="100" max="180" step="5" value="'+(Number(view[2])||100)+'" data-photo-axis="zoom"></label></div>':'';
  return '<label class="inline-photo-upload">Foto '+(i+1)+' — '+escapeCmsHtml(t.label)+'<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-inline-image-input="'+escapeCmsHtml(t.key)+'"></label>'+controls;
 }).join('');
 const bar=document.createElement('div');
 bar.className='inline-tab-editor';
 bar.innerHTML='<div class="inline-editor-topbar"><strong>EDITOR VISUAL • ESTILO CANVA</strong><button type="button" data-inline-move aria-pressed="false">↔ Mover painel</button></div><button type="button" data-inline-select aria-pressed="false">▣ Selecionar elemento</button><div class="inline-add-content"><label>Adicionar conteúdo <select data-add-block-type><option value="heading">Título</option><option value="text">Texto</option><option value="card">Cartão</option><option value="quote">Destaque</option><option value="divider">Divisor</option></select></label><button type="button" data-add-block>＋ Adicionar à página</button></div><button type="button" data-inline-move-element aria-pressed="false">↔ Mover elemento</button><div class="inline-element-tools" hidden><strong data-selected-name>Elemento selecionado</strong><label>Deslocar horizontal <input type="range" min="-500" max="500" value="0" data-layout-control="x"></label><label>Deslocar vertical <input type="range" min="-500" max="500" value="0" data-layout-control="y"></label><label>Largura <input type="range" min="20" max="1200" value="300" data-layout-control="width"></label><label>Altura <input type="range" min="10" max="900" value="100" data-layout-control="height"></label><label>Tamanho do texto <input type="range" min="8" max="100" value="16" data-layout-control="fontSize"></label><label>Escala geral <input type="range" min="50" max="200" value="100" data-layout-control="scale"></label><div class="rcpv-design-tools"><strong>APARÊNCIA DO ELEMENTO</strong><label>Cor do texto <input type="color" value="#ffffff" data-style-control="color"></label><label>Fundo <input type="color" value="#183522" data-style-control="backgroundColor"></label><label>Fonte <select data-style-control="fontFamily"><option value="inherit">Padrão do site</option><option value="Arial, sans-serif">Arial</option><option value="Georgia, serif">Georgia</option><option value="Verdana, sans-serif">Verdana</option><option value="Trebuchet MS, sans-serif">Trebuchet</option><option value="Courier New, monospace">Courier New</option></select></label><label>Alinhamento <select data-style-control="textAlign"><option value="left">Esquerda</option><option value="center">Centro</option><option value="right">Direita</option><option value="justify">Justificado</option></select></label><label>Arredondamento <input type="range" min="0" max="48" value="0" data-style-control="borderRadius"></label><label>Espaçamento interno <input type="range" min="0" max="48" value="0" data-style-control="padding"></label><label>Opacidade <input type="range" min="10" max="100" value="100" data-style-control="opacity" data-style-percent></label><div class="rcpv-format-buttons"><button type="button" data-format="bold"><b>N</b> Negrito</button><button type="button" data-format="italic"><i>I</i> Itálico</button><button type="button" data-format="underline"><u>S</u> Sublinhado</button></div><button type="button" data-layout-reset>Restaurar elemento</button></div></div><span>Selecione um elemento da página para mover e redimensionar.</span>'+
  (imageInputs?'<div class="inline-photo-list">'+imageInputs+'</div>':'')+
  '<label class="inline-bg-upload">Imagem de fundo desta aba <input type="file" accept="image/png,image/jpeg,image/webp" data-inline-image-input="background:'+escapeCmsHtml(section.dataset.page||section.id||'pagina')+'"></label>'+
  '<div class="inline-editor-actions"><button type="button" data-inline-save>Salvar alterações</button><button type="button" data-inline-cancel>Cancelar</button><button type="button" data-inline-done>Concluir</button></div><small data-inline-status role="status">Suas alterações só serão publicadas quando você tocar em Salvar alterações.</small>';
 // O editor fica fora do painel da bolha para não ser cortado pelo overflow do menu.
 bar.style.position='fixed';
 bar.style.left='auto';
 bar.style.right='12px';
 bar.style.bottom='max(12px, env(safe-area-inset-bottom))';
 bar.style.top='auto';
 bar.style.width='min(440px, calc(100vw - 28px))';
 bar.style.maxWidth='440px';
 bar.style.maxHeight='min(52dvh, 460px)';
 bar.style.overflowY='auto';
 bar.style.zIndex='100600';
  bar.style.boxSizing='border-box';
  bar.classList.add('inline-editor-compact');
 document.body.appendChild(bar);
 const blockType=bar.querySelector('[data-add-block-type]');
 bar.querySelector('[data-add-block]').addEventListener('click',()=>{
  const type=blockType.value;
  if(type==='divider'){
   const line=document.createElement('div');line.className='rcpv-added-divider';line.dataset.customBlock='divider';customHost.appendChild(line);
  }else{
   const block=document.createElement(type==='card'?'article':'div');
   block.className='rcpv-added-block rcpv-added-'+type;block.dataset.customBlock=type;
   if(type==='heading'){const h=document.createElement('h3');h.contentEditable='true';h.textContent='Novo título';block.appendChild(h);}
   else if(type==='quote'){const q=document.createElement('blockquote');q.contentEditable='true';q.textContent='Escreva aqui uma frase ou destaque importante.';block.appendChild(q);}
   else if(type==='card'){const tag=document.createElement('span');tag.className='rcpv-added-kicker';tag.textContent='RCPV 7 RISING';const h=document.createElement('h3');h.contentEditable='true';h.textContent='Novo destaque';const p=document.createElement('p');p.contentEditable='true';p.textContent='Clique neste texto para editar as informações.';block.append(tag,h,p);}
   else {block.contentEditable='true';block.textContent='Clique aqui e escreva seu conteúdo.';}
   customHost.appendChild(block);
  }
  const added=customHost.lastElementChild;
  if(added){
   const key='layout:'+(section.dataset.page||section.id||'pagina')+':custom:'+Date.now();
   added.dataset.cmsLayout=key;
   targets.push({key,type:'layout',element:added,label:(section.dataset.page||section.id)+' / novo bloco',value:''});
  }
  added?.scrollIntoView({behavior:'smooth',block:'center'});
  bar.querySelector('[data-inline-status]').textContent='Novo conteúdo adicionado. Você pode editar, selecionar, mover e redimensionar o bloco antes de salvar.';
 }); 
 // O botão Mover ativa/desativa o reposicionamento do painel.
 const moveButton=bar.querySelector('[data-inline-move]');
 const selectButton=bar.querySelector('[data-inline-select]');
 const toolsBox=bar.querySelector('.inline-element-tools');
 let selectedTarget=null,selectMode=false;
 const controls=['x','y','width','height','fontSize','scale'];
 const getLayout=target=>({...((rcpvCmsData['layout:'+target.key]&&typeof rcpvCmsData['layout:'+target.key]==='object')?rcpvCmsData['layout:'+target.key]:{})});
 const updateControlValues=()=>{
  if(!selectedTarget)return;
  const el=selectedTarget.element, saved=getLayout(selectedTarget);
  const values={x:saved.x??(parseFloat(el.style.left)||0),y:saved.y??(parseFloat(el.style.top)||0),width:saved.width??Math.round(el.getBoundingClientRect().width),height:saved.height??Math.round(el.getBoundingClientRect().height),fontSize:saved.fontSize??(parseFloat(getComputedStyle(el).fontSize)||16),scale:Math.round((saved.scale??(parseFloat(el.style.scale)||1))*100)};
  controls.forEach(k=>{const input=toolsBox.querySelector('[data-layout-control="'+k+'"]');if(input)input.value=String(values[k]);});
 };
 const applySelected=()=>{
  if(!selectedTarget)return;
  const el=selectedTarget.element;
  const val=k=>Number(toolsBox.querySelector('[data-layout-control="'+k+'"]').value);
  el.style.position='relative';el.style.left=val('x')+'px';el.style.top=val('y')+'px';
  el.style.width=val('width')+'px';el.style.height=val('height')+'px';
  el.style.fontSize=val('fontSize')+'px';el.style.scale=String(val('scale')/100);
 };
 selectButton.addEventListener('click',()=>{
  selectMode=!selectMode;selectButton.setAttribute('aria-pressed',String(selectMode));
  selectButton.textContent=selectMode?'✓ Toque no elemento':'▣ Selecionar elemento';
  bar.classList.toggle('inline-editor-selecting',selectMode);
  bar.querySelector('[data-inline-status]').textContent=selectMode?'Toque no texto, foto, botão ou bloco que deseja editar.':'Seleção desativada.';
 });
 const moveElementButton=bar.querySelector('[data-inline-move-element]');
 let moveElementMode=false,elementDragging=false,elementPointerId=null,elementStartX=0,elementStartY=0,elementStartLeft=0,elementStartTop=0;
 const selectTargetFromEvent=event=>{
  // Escolhe o elemento visual mais próximo do toque; funciona em texto, imagem,
  // cartões, botões, colunas e também em áreas maiores da seção.
  const hit=event.target.closest('[data-cms-layout]');
  if(hit&&section.contains(hit)){
   const image=targets.find(t=>t.element===hit&&t.type==='image');
   if(image)return image;
   const found=targets.find(t=>t.element===hit&&t.type==='layout');
   if(found)return found;
  }
  const candidates=[...section.querySelectorAll('[data-cms-layout]')]
   .filter(el=>{const r=el.getBoundingClientRect();return event.clientX>=r.left&&event.clientX<=r.right&&event.clientY>=r.top&&event.clientY<=r.bottom;})
   .sort((a,b)=>(a.getBoundingClientRect().width*a.getBoundingClientRect().height)-(b.getBoundingClientRect().width*b.getBoundingClientRect().height));
  const fallback=candidates[0];
  if(!fallback)return null;
  return targets.find(t=>t.element===fallback&&t.type==='image')
    ||targets.find(t=>t.element===fallback&&t.type==='layout')
    ||null;
 };
 const showSelectedTarget=target=>{
  if(!target)return;
  selectedTarget=target;toolsBox.hidden=false;
  toolsBox.querySelector('[data-selected-name]').textContent='Selecionado: '+(target.label||target.element.tagName.toLowerCase());
  updateControlValues();
 };
 selectButton.addEventListener('click',()=>{
  moveElementMode=false;moveElementButton.setAttribute('aria-pressed','false');moveElementButton.textContent='↔ Mover elemento';
  bar.classList.remove('inline-editor-moving-element');
  selectedTarget?.element.classList.remove('rcpv-moving-target');
 });
 moveElementButton.addEventListener('click',()=>{
  moveElementMode=!moveElementMode;
  moveElementButton.setAttribute('aria-pressed',String(moveElementMode));
  moveElementButton.textContent=moveElementMode?'✓ Arraste o selecionado':'↔ Mover elemento';
  selectedTarget?.element.classList.toggle('rcpv-moving-target',moveElementMode);
  selectMode=false;selectButton.setAttribute('aria-pressed','false');selectButton.textContent='▣ Selecionar elemento';
  bar.classList.toggle('inline-editor-moving-element',moveElementMode);
  bar.querySelector('[data-inline-status]').textContent=moveElementMode?(selectedTarget?'Arraste o elemento selecionado diretamente na página.':'Primeiro selecione um elemento; depois arraste-o.'):'Movimentação desativada.';
 });
 section.addEventListener('click',event=>{
  if(!selectMode||bar.contains(event.target))return;
  const target=selectTargetFromEvent(event);if(!target)return;
  event.preventDefault();event.stopPropagation();
  if(target.type==='image'){
   const picker=bar.querySelector('[data-inline-image-input="'+target.key+'"]');
   if(picker){bar.querySelector('[data-inline-status]').textContent='Escolha a nova imagem para este espaço.';picker.click();return;}
  }
  showSelectedTarget(target);
 },true);
 section.addEventListener('pointerdown',event=>{
  if(!moveElementMode||!selectedTarget||bar.contains(event.target)||!selectedTarget.element.contains(event.target))return;
  if(event.button!==undefined&&event.button!==0)return;
  const el=selectedTarget.element;
  elementDragging=true;elementPointerId=event.pointerId;elementStartX=event.clientX;elementStartY=event.clientY;
  elementStartLeft=parseFloat(el.style.left)||0;elementStartTop=parseFloat(el.style.top)||0;
  el.style.position='relative';el.setPointerCapture?.(event.pointerId);
  event.preventDefault();event.stopPropagation();
 },true);
 section.addEventListener('pointermove',event=>{
  if(!elementDragging||event.pointerId!==elementPointerId)return;
  const el=selectedTarget.element;
  el.style.left=(elementStartLeft+event.clientX-elementStartX)+'px';
  el.style.top=(elementStartTop+event.clientY-elementStartY)+'px';
  updateControlValues();event.preventDefault();
 },true);
 const finishElementDrag=event=>{
  if(!elementDragging||event.pointerId!==elementPointerId)return;
  elementDragging=false;elementPointerId=null;
  bar.querySelector('[data-inline-status]').textContent='Posição atualizada. Toque em Salvar alterações para publicar.';
 };
 section.addEventListener('pointerup',finishElementDrag,true);
 section.addEventListener('pointercancel',finishElementDrag,true);
 controls.forEach(k=>toolsBox.querySelector('[data-layout-control="'+k+'"]').addEventListener('input',applySelected));
 const styleKeys=['color','backgroundColor','fontFamily','textAlign','borderRadius','padding','opacity'];
 toolsBox.querySelectorAll('[data-style-control]').forEach(input=>input.addEventListener('input',()=>{if(!selectedTarget)return;const key=input.dataset.styleControl;selectedTarget.element.style[key]=key==='borderRadius'||key==='padding'?input.value+'px':key==='opacity'?String(Number(input.value)/100):input.value;}));
 toolsBox.querySelectorAll('[data-format]').forEach(button=>button.addEventListener('click',()=>{if(!selectedTarget)return;const el=selectedTarget.element;const mode=button.dataset.format;if(mode==='bold')el.style.fontWeight=el.style.fontWeight==='700'?'':'700';if(mode==='italic')el.style.fontStyle=el.style.fontStyle==='italic'?'':'italic';if(mode==='underline')el.style.textDecoration=el.style.textDecoration==='underline'?'':'underline';}));
 toolsBox.querySelector('[data-layout-reset]').addEventListener('click',()=>{
  if(!selectedTarget)return;
  ['left','top','width','height','fontSize','scale','position'].forEach(p=>selectedTarget.element.style.removeProperty(p));
  delete rcpvCmsData['layout:'+selectedTarget.key];updateControlValues();
 });
 const dragHandle=bar.querySelector('.inline-editor-topbar');
 let moveMode=false,dragging=false,startX=0,startY=0,startLeft=0,startTop=0;
 moveButton.addEventListener('click',()=>{
  moveMode=!moveMode;
  moveButton.setAttribute('aria-pressed',String(moveMode));
  moveButton.textContent=moveMode?'✓ Modo mover ligado':'↔ Mover painel';
  bar.classList.toggle('inline-editor-moving',moveMode);
  dragHandle.style.touchAction=moveMode?'none':'';
  bar.querySelector('[data-inline-status]').textContent=moveMode?'MODO MOVER ATIVO: arraste o painel pela faixa do título (fora do botão).':'Modo mover desativado.';
 });
 // Arraste no cabeçalho, com eventos no documento para não perder o gesto no Android.
 dragHandle.addEventListener('pointerdown',event=>{
  if(!moveMode||event.target.closest('button,input,select,label'))return;
  if(event.pointerType==='mouse'&&event.button!==0)return;
  const rect=bar.getBoundingClientRect();
  dragging=true;startX=event.clientX;startY=event.clientY;
  startLeft=rect.left;startTop=rect.top;
  bar.style.left=startLeft+'px';bar.style.top=startTop+'px';
  bar.style.right='auto';bar.style.bottom='auto';bar.style.transform='none';
  dragHandle.style.cursor='grabbing';
  event.preventDefault();
 });
 const onPanelPointerMove=event=>{
  if(!dragging)return;
  const rect=bar.getBoundingClientRect();
  const left=Math.max(4,Math.min(window.innerWidth-rect.width-4,startLeft+event.clientX-startX));
  const top=Math.max(4,Math.min(window.innerHeight-rect.height-4,startTop+event.clientY-startY));
  bar.style.left=left+'px';bar.style.top=top+'px';
  event.preventDefault?.();
 };
 const stopDrag=()=>{if(!dragging)return;dragging=false;dragHandle.style.cursor='grab';};
 document.addEventListener('pointermove',onPanelPointerMove,{passive:false});
 document.addEventListener('pointerup',stopDrag);
 document.addEventListener('pointercancel',stopDrag);
 window.addEventListener('blur',stopDrag);
 dragHandle.style.touchAction='none';
 dragHandle.style.cursor='grab';
 bar.querySelectorAll('[data-photo-controls]').forEach(group=>{
  const target=targets.find(t=>t.key===group.dataset.photoControls);if(!target)return;
  const val=axis=>Number(group.querySelector('[data-photo-axis="'+axis+'"]')?.value||(axis==='zoom'?100:50));
  const update=()=>{target.element.style.objectPosition=val('x')+'% '+val('y')+'%';target.element.style.transform='scale('+(val('zoom')/100)+')';};
  group.querySelectorAll('input[type=range]').forEach(input=>input.addEventListener('input',update));
 });
 bar.querySelectorAll('[data-inline-image-input]').forEach(input=>{
  input.addEventListener('change',()=>{
   const file=input.files?.[0];if(!file)return;
   if(!file.type.startsWith('image/')){bar.querySelector('[data-inline-status]').textContent='Escolha um arquivo de imagem.';input.value='';return;}
   if(file.size>8*1024*1024){bar.querySelector('[data-inline-status]').textContent='A imagem deve ter no máximo 8 MB.';input.value='';return;}
   const reader=new FileReader();
   reader.onload=()=>{
    if(input.dataset.inlineImageInput.startsWith('background:')){
     section.style.backgroundImage='linear-gradient(rgba(5,10,7,.78),rgba(5,10,7,.88)),url("'+String(reader.result)+'")';
     section.style.backgroundSize='cover';section.style.backgroundPosition='center';
    }else{
     const target=targets.find(t=>t.key===input.dataset.inlineImageInput);
     if(target){
      target.element.src=String(reader.result);
      target.element.hidden=false;
      const placeholder=target.element.parentElement?.querySelector('.person-photo-add');
      if(placeholder)placeholder.hidden=true;
     }
    }
    bar.querySelector('[data-inline-status]').textContent='Prévia atualizada. Toque em Salvar alterações para publicar.';
   };
   reader.onerror=()=>{bar.querySelector('[data-inline-status]').textContent='Não foi possível abrir esta imagem.';};
   reader.readAsDataURL(file);
  });
 });
 bar.querySelector('[data-inline-cancel]').addEventListener('click',async()=>{
  fecharEdicaoInline();await carregarConteudoCms().catch(()=>{});
 });
 bar.querySelector('[data-inline-done]').addEventListener('click',()=>fecharEdicaoInline());
 bar.querySelector('[data-inline-save]').addEventListener('click',async()=>{
  const currentRole=await consultarPapelAdmin().catch(()=>null);
  if(!rcpvRoleCanEdit(currentRole)){bar.querySelector('[data-inline-status]').textContent='Acesso negado. Somente proprietário e administradores podem salvar.';return;}
  const save=bar.querySelector('[data-inline-save]');
  const status=bar.querySelector('[data-inline-status]');
  save.disabled=true;status.textContent='Salvando textos e enviando fotos...';
  try{
   const next={...rcpvCmsData};
   targets.forEach(t=>{
    if(t.type==='layout'){
     const el=t.element;
     const x=parseFloat(el.style.left),y=parseFloat(el.style.top),width=parseFloat(el.style.width),height=parseFloat(el.style.height),fontSize=parseFloat(el.style.fontSize),scale=parseFloat(el.style.scale);
     const layout={};
     if(Number.isFinite(x))layout.x=x;if(Number.isFinite(y))layout.y=y;
     if(Number.isFinite(x)||Number.isFinite(y))layout.position=el.style.position||'relative';
     if(Number.isFinite(width)&&width>0)layout.width=width;if(Number.isFinite(height)&&height>0)layout.height=height;
     if(Number.isFinite(fontSize)&&fontSize>0)layout.fontSize=fontSize;if(Number.isFinite(scale)&&scale>0)layout.scale=scale;
     ['color','backgroundColor','fontFamily','fontWeight','textDecoration','fontStyle','textAlign','borderRadius','padding','border','opacity'].forEach(k=>{const value=el.style[k];if(value)layout[k]=value;});
     if(Object.keys(layout).length)next['layout:'+t.key]=layout;
    }
    if(t.type==='text')next[t.key]=t.element.textContent.trim();
    if(t.type==='image'&&t.element.classList.contains('person-photo-image')){
     const group=bar.querySelector('[data-photo-controls="'+t.key+'"]');
     if(group){
      const val=axis=>Number(group.querySelector('[data-photo-axis="'+axis+'"]')?.value||(axis==='zoom'?100:50));
      next['photo-view:'+t.key]=val('x')+','+val('y')+','+val('zoom');
     }
    }
   });
   next['custom-blocks:'+(section.dataset.page||section.id||'pagina')]=[...customHost.children].map(block=>({
    type:block.dataset.customBlock||'text',
    html:[...block.children].map(child=>({tag:child.tagName.toLowerCase(),text:child.textContent.trim()})),
    text:block.textContent.trim()
   }));
   const ur=await supabase.auth.getUser();
   if(ur.error||!ur.data.user)throw new Error('Sua sessão expirou. Entre novamente.');
   const files=[...bar.querySelectorAll('[data-inline-image-input]')];
   for(const input of files){
    const file=input.files?.[0];if(!file)continue;
    if(file.size>8*1024*1024)throw new Error('Cada imagem deve ter no máximo 8 MB.');
    if(!file.type.startsWith('image/'))throw new Error('O arquivo selecionado não é uma imagem.');
    const ext=(file.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg';
    const key=input.dataset.inlineImageInput;
    const path='site/'+key.replace(/[^a-zA-Z0-9_-]/g,'_')+'-'+Date.now()+'-'+Math.random().toString(36).slice(2,7)+'.'+ext;
    const {error:uploadError}=await supabase.storage.from('rcpv7-assets').upload(path,file,{upsert:false,contentType:file.type});
    if(uploadError)throw new Error('Falha ao enviar '+file.name+': '+uploadError.message);
    const {data:publicData}=supabase.storage.from('rcpv7-assets').getPublicUrl(path);
    if(!publicData?.publicUrl)throw new Error('O armazenamento não retornou o endereço público da imagem.');
    next[key]=publicData.publicUrl;
   }
   const {error:saveError}=await supabase.from('site_content').upsert({
    content_key:RCPV_CMS_KEY,content_value:next,updated_at:new Date().toISOString(),updated_by:ur.data.user.id
   },{onConflict:'content_key'});
   if(saveError)throw new Error('Falha ao gravar no banco: '+saveError.message);
   rcpvCmsData=next;
   files.forEach(input=>{if(input.files?.length)input.value='';});
   aplicarConteudoCms();
   sincronizarPreviaEquipe();
   coletarAlvosCms();
   status.textContent='✓ Salvo com sucesso! Textos, imagens e ajustes foram publicados no site.';
   save.textContent='Salvo ✓';
   save.disabled=false;
  }catch(error){
   status.textContent='Não foi possível salvar: '+error.message;
   save.disabled=false;
  }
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
      rcpvCmsData=next;aplicarConteudoCms();sincronizarPreviaEquipe();renderFields();status.textContent='Alterações publicadas e salvas!';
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


const RCPV_RECORD_TYPES={
  equipes:{label:'Equipes',fields:[['name','Nome da equipe'],['badge_url','URL do escudo'],['manager','Treinador / responsável']]},
  jogadores:{label:'Jogadores',fields:[['name','Nome do jogador'],['nickname','Apelido no jogo'],['team','Equipe'],['country','País'],['photo_url','URL da foto']]},
  campeonatos:{label:'Campeonatos',fields:[['name','Nome do campeonato'],['category','Categoria / formato'],['status','Status'],['description','Descrição']]},
  temporadas:{label:'Temporadas',fields:[['name','Nome da temporada'],['year','Ano'],['competition','Campeonato'],['start_date','Início'],['end_date','Encerramento'],['status','Status']]},
  partidas:{label:'Partidas e resultados',fields:[['competition','Campeonato'],['date','Data e horário'],['round','Rodada / fase'],['home','Equipe mandante'],['away','Equipe visitante'],['home_score','Gols do mandante'],['away_score','Gols do visitante'],['status','Status (agendada/finalizada)']]},
  artilharia:{label:'Artilharia e estatísticas',fields:[['name','Jogador'],['team','Equipe'],['competition','Campeonato'],['goals','Gols'],['assists','Assistências']]},
  premiacoes:{label:'Premiações e campeões',fields:[['name','Título / premiação'],['recipient','Treinador / jogador'],['team','Equipe'],['competition','Campeonato'],['season','Temporada'],['description','Observações']]},
  depoimentos:{label:'Depoimentos',fields:[['name','Nome do participante'],['quote','Depoimento'],['team','Equipe'],['season','Temporada'],['photo_url','URL da foto']]},
  ocorrencias:{label:'Ocorrências e disciplina',fields:[['name','Título da ocorrência'],['date','Data'],['team','Equipe envolvida'],['category','Tipo'],['status','Situação'],['description','Relato / decisão']]},
  regulamentos:{label:'Regras e regulamentos',fields:[['name','Título da regra'],['category','Categoria'],['description','Texto da regra']]},
  noticias:{label:'Notícias e comunicados',fields:[['name','Título'],['date','Data'],['description','Texto da notícia'],['photo_url','URL da imagem']]}
};
let rcpvRecords=[],rcpvEditingRecord=null;
const rcpvEscape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function buscarRegistrosRcpv(){
  const {data,error}=await supabase.from('site_records').select('id,record_type,title,data,sort_order,created_at,updated_at').order('sort_order',{ascending:true}).order('created_at',{ascending:false});
  if(error)throw error;rcpvRecords=data||[];return rcpvRecords;
}
function montarCampoRegistro(key,label,value=''){
  const isLong=['description'].includes(key);
  const field=isLong
    ? '<textarea data-record-field="'+key+'" rows="4">'+rcpvEscape(value)+'</textarea>'
    : '<input data-record-field="'+key+'" value="'+rcpvEscape(value)+'" '+(['home_score','away_score','goals','assists','year'].includes(key)?'type="number" min="0" step="1"':'type="text"')+'>';
  return '<label class="cms-field">'+rcpvEscape(label)+field+'</label>';
}
function renderizarGestaoAdmin(){
  const area=document.getElementById('adminDataArea');if(!area)return;
  const type=area.querySelector('#recordType')?.value||'equipes';
  const config=RCPV_RECORD_TYPES[type];
  const current=rcpvEditingRecord?.record_type===type?rcpvEditingRecord:null;
  area.querySelector('#recordFields').innerHTML=config.fields.map(([key,label])=>montarCampoRegistro(key,label,current?.data?.[key]??'')).join('');
  area.querySelector('#recordFormTitle').textContent=current?'Editar registro':'Novo registro';
  area.querySelector('#recordSave').textContent=current?'Salvar edição':'Cadastrar';
  area.querySelector('#recordCancel').hidden=!current;
  const list=area.querySelector('#recordList');
  const rows=rcpvRecords.filter(r=>r.record_type===type);
  list.innerHTML=rows.length?rows.map(r=>'<div class="record-row"><div><b>'+rcpvEscape(r.title)+'</b><small>'+rcpvEscape(r.data?.team||r.data?.date||r.data?.status||config.label)+'</small></div><div><button type="button" data-edit-record="'+r.id+'">Editar</button><button type="button" class="admin-remove" data-delete-record="'+r.id+'">Excluir</button></div></div>').join(''):'<p class="admin-sub">Nenhum registro cadastrado nesta categoria.</p>';
  list.querySelectorAll('[data-edit-record]').forEach(btn=>btn.addEventListener('click',()=>{rcpvEditingRecord=rcpvRecords.find(r=>r.id===btn.dataset.editRecord)||null;renderizarGestaoAdmin();}));
  list.querySelectorAll('[data-delete-record]').forEach(btn=>btn.addEventListener('click',async()=>{if(!confirm('Excluir este registro?'))return;const {error}=await supabase.from('site_records').delete().eq('id',btn.dataset.deleteRecord);if(error){area.querySelector('#recordStatus').textContent='Erro ao excluir: '+error.message;return;}rcpvEditingRecord=null;await recarregarRegistrosRcpv();}));
}
async function recarregarRegistrosRcpv(){
  const area=document.getElementById('adminDataArea');if(area)area.querySelector('#recordStatus').textContent='Atualizando registros...';
  try{await buscarRegistrosRcpv();renderizarGestaoAdmin();await renderizarDadosPublicosRcpv();if(area)area.querySelector('#recordStatus').textContent='Dados atualizados.';}
  catch(error){if(area)area.querySelector('#recordStatus').textContent='Não foi possível carregar. Execute supabase/site_records_setup.sql. '+error.message;}
}
async function iniciarGestaoCampeonato(){
  const area=document.getElementById('adminDataArea');if(!area)return;
  area.innerHTML='<div class="admin-cms"><div class="admin-cms-title"><div><strong>COMPETIÇÕES E TEMPORADAS</strong><p>Adicione uma nova competição e acompanhe as temporadas cadastradas.</p></div><button type="button" id="recordsReload">Atualizar</button></div><label class="cms-label">Competição</label><select id="recordType">'+Object.entries(RCPV_RECORD_TYPES).map(([k,v])=>'<option value="'+k+'">'+v.label+'</option>').join('')+'</select><form id="recordForm"><h3 id="recordFormTitle">Novo registro</h3><div id="recordFields"></div><button class="cms-save" id="recordSave" type="submit">Cadastrar</button><button type="button" id="recordCancel" hidden>Cancelar edição</button></form><div id="recordList"></div><p id="recordStatus" class="admin-status" role="status"></p></div>';
  area.querySelector('#recordType').addEventListener('change',()=>{rcpvEditingRecord=null;renderizarGestaoAdmin();});
  area.querySelector('#recordsReload').addEventListener('click',recarregarRegistrosRcpv);
  area.querySelector('#recordCancel').addEventListener('click',()=>{rcpvEditingRecord=null;renderizarGestaoAdmin();});
  area.querySelector('#recordForm').addEventListener('submit',async event=>{
    event.preventDefault();const type=area.querySelector('#recordType').value,config=RCPV_RECORD_TYPES[type],data={};
    area.querySelectorAll('[data-record-field]').forEach(input=>data[input.dataset.recordField]=input.value.trim());
    const title=data.name||((data.home||'')+' x '+(data.away||''))||data.title||'';
    if(!title){area.querySelector('#recordStatus').textContent='Preencha o nome ou título do registro.';return;}
    if(type==='partidas'&&(!data.home||!data.away)){area.querySelector('#recordStatus').textContent='Informe as duas equipes da partida.';return;}
    if(rcpvEditingRecord&&type==='partidas'&&data.status==='finalizada'&&(data.home_score===''||data.away_score==='')){area.querySelector('#recordStatus').textContent='Informe os dois placares para finalizar a partida.';return;}
    const payload={record_type:type,title,data,updated_at:new Date().toISOString()};
    area.querySelector('#recordSave').disabled=true;area.querySelector('#recordStatus').textContent='Salvando...';
    const result=rcpvEditingRecord?await supabase.from('site_records').update(payload).eq('id',rcpvEditingRecord.id):await supabase.from('site_records').insert(payload);
    area.querySelector('#recordSave').disabled=false;
    if(result.error){area.querySelector('#recordStatus').textContent='Erro ao salvar: '+result.error.message;return;}
    rcpvEditingRecord=null;await recarregarRegistrosRcpv();area.querySelector('#recordStatus').textContent='Registro salvo e publicado.';
  });
  try{await buscarRegistrosRcpv();renderizarGestaoAdmin();}catch(error){area.innerHTML='<div class="admin-cms"><strong>GESTÃO DO CAMPEONATO</strong><p>Execute o arquivo <b>supabase/site_records_setup.sql</b> no SQL Editor do Supabase para habilitar os cadastros.</p><p class="cms-error">'+rcpvEscape(error.message)+'</p></div>';}
}
function rcpvPublicCard(title,detail,extra=''){
  const article=document.createElement('article');article.className='home-info-card';
  const h=document.createElement('h3');h.textContent=title;article.appendChild(h);
  if(detail){const p=document.createElement('p');p.textContent=detail;article.appendChild(p);}
  if(extra){const small=document.createElement('small');small.textContent=extra;article.appendChild(small);}
  return article;
}
async function renderizarDadosPublicosRcpv(){
  const records=await buscarRegistrosRcpv().catch(()=>null);
  if(!records)return;
  const byType=type=>records.filter(r=>r.record_type===type);
  const card=(title,detail,meta,kind='')=>{
    const el=document.createElement('article');el.className='rcpv-data-card '+kind;
    const h=document.createElement('h3');h.textContent=title||'Registro';el.appendChild(h);
    if(detail){const p=document.createElement('p');p.textContent=detail;el.appendChild(p);}
    if(meta){const small=document.createElement('small');small.textContent=meta;el.appendChild(small);}
    return el;
  };
  const renderGroup=(host,groupClass,title,items,mapper)=>{
    if(!host)return;
    let wrap=host.querySelector(':scope > .'+groupClass);
    if(!wrap){wrap=document.createElement('div');wrap.className='rcpv-live-group '+groupClass;const heading=document.createElement('div');heading.className='rcpv-live-heading';const h=document.createElement('h3');h.textContent=title;heading.appendChild(h);wrap.appendChild(heading);host.appendChild(wrap);}
    wrap.querySelectorAll('.rcpv-data-grid,.rcpv-data-empty').forEach(el=>el.remove());
    const grid=document.createElement('div');grid.className='rcpv-data-grid';
    if(!items.length){const empty=document.createElement('p');empty.className='rcpv-data-empty';empty.textContent='Nenhum registro publicado nesta área ainda.';grid.appendChild(empty);}
    else items.forEach(item=>grid.appendChild(mapper(item)));
    wrap.appendChild(grid);
  };
  const participantHost=document.querySelector('#participantes .participants-placeholder')||document.querySelector('#participantes .rcpv-participants-host');
  renderGroup(participantHost,'rcpv-participants-live','JOGADORES E EQUIPES',[...byType('equipes'),...byType('jogadores')],r=>card(r.title,r.data?.nickname?[r.data.nickname,r.data.team].filter(Boolean).join(' • '):(r.data?.manager||r.data?.country||''),r.record_type==='equipes'?'EQUIPE':'JOGADOR'));
  const competitionHost=document.querySelector('#campeonatos .competition-grid');
  if(competitionHost){
    const items=byType('campeonatos');
    if(items.length){competitionHost.innerHTML='';items.forEach(r=>competitionHost.appendChild(card(r.title,r.data?.description,[r.data?.category,r.data?.status].filter(Boolean).join(' • '),'competition-live-card')));}
  }
  const seasonHost=document.querySelector('#campeonatos');
  renderGroup(seasonHost,'rcpv-seasons-live','TEMPORADAS',byType('temporadas'),r=>card(r.title,[r.data?.competition,r.data?.year].filter(Boolean).join(' • '),[r.data?.start_date,r.data?.end_date,r.data?.status].filter(Boolean).join(' • ')));
  const matchesHost=document.querySelector('#jogos .empty-panel');
  if(matchesHost){
    matchesHost.innerHTML='';
    const heading=document.createElement('b');heading.textContent='AGENDA E RESULTADOS';matchesHost.appendChild(heading);
    const matches=[...byType('partidas')].sort((a,b)=>String(a.data?.date||'').localeCompare(String(b.data?.date||'')));
    if(!matches.length){const p=document.createElement('p');p.textContent='Os confrontos cadastrados pela organização aparecerão aqui.';matchesHost.appendChild(p);}
    matches.forEach(r=>{
      const d=r.data||{},finished=String(d.status||'').toLowerCase()==='finalizada';
      const row=document.createElement('article');row.className='rcpv-match-row';
      const meta=document.createElement('small');meta.textContent=[d.competition,d.round,d.date].filter(Boolean).join(' • ')||'PARTIDA';row.appendChild(meta);
      const score=document.createElement('div');score.className='rcpv-match-score';
      const home=document.createElement('strong');home.textContent=d.home||'Mandante';
      const result=document.createElement('b');result.textContent=finished?(d.home_score+' × '+d.away_score):'VS';
      const away=document.createElement('strong');away.textContent=d.away||'Visitante';
      score.append(home,result,away);row.appendChild(score);
      const status=document.createElement('small');status.className='rcpv-match-status';status.textContent=finished?'RESULTADO FINAL':(d.status||'AGENDADA').toUpperCase();row.appendChild(status);
      matchesHost.appendChild(row);
    });
  }
  const tbody=document.querySelector('#classificacao tbody');
  if(tbody){
    const competitionSelect=document.getElementById('rcpvStandingsCompetition');
    const seasonSelect=document.getElementById('rcpvStandingsSeason');
    const title=document.getElementById('rcpvStandingsTitle');
    const meta=document.getElementById('rcpvStandingsMeta');
    const previousCompetition=competitionSelect?.value||'';
    const previousSeason=seasonSelect?.value||'';
    if(competitionSelect){
      const competitions=[...new Set(byType('campeonatos').map(r=>r.title).filter(Boolean))];
      competitionSelect.innerHTML='<option value="">Todos os campeonatos</option>'+competitions.map(name=>'<option value="'+rcpvEscape(name)+'">'+rcpvEscape(name)+'</option>').join('');
      if(competitions.includes(previousCompetition))competitionSelect.value=previousCompetition;
    }
    const selectedCompetition=competitionSelect?.value||'';
    const seasons=[...new Set(byType('partidas').filter(r=>!selectedCompetition||r.data?.competition===selectedCompetition).map(r=>r.data?.season).filter(Boolean))];
    if(seasonSelect){
      seasonSelect.innerHTML='<option value="">Todas as temporadas</option>'+seasons.map(name=>'<option value="'+rcpvEscape(name)+'">'+rcpvEscape(name)+'</option>').join('');
      if(seasons.includes(previousSeason))seasonSelect.value=previousSeason;
    }
    const selectedSeason=seasonSelect?.value||'';
    const matches=byType('partidas').filter(r=>(!selectedCompetition||r.data?.competition===selectedCompetition)&&(!selectedSeason||r.data?.season===selectedSeason));
    const stats={};
    const ensure=name=>stats[name]||(stats[name]={team:name,pts:0,j:0,v:0,e:0,d:0,gp:0,gc:0});
    const relevantTeams=new Set(matches.flatMap(r=>[r.data?.home,r.data?.away]).filter(Boolean));
    if(!selectedCompetition&&!selectedSeason)byType('equipes').forEach(r=>{const name=r.data?.name||r.title;if(name)ensure(name);});
    else relevantTeams.forEach(ensure);
    matches.filter(r=>String(r.data?.status||'').trim().toLowerCase()==='finalizada').forEach(r=>{
      const d=r.data||{},hs=Number(d.home_score),as=Number(d.away_score);
      if(!d.home||!d.away||d.home_score===''||d.away_score===''||!Number.isInteger(hs)||!Number.isInteger(as)||hs<0||as<0)return;
      const home=ensure(d.home),away=ensure(d.away);
      home.j++;away.j++;home.gp+=hs;home.gc+=as;away.gp+=as;away.gc+=hs;
      if(hs>as){home.v++;home.pts+=3;away.d++;}
      else if(hs<as){away.v++;away.pts+=3;home.d++;}
      else{home.e++;away.e++;home.pts++;away.pts++;}
    });
    const ranking=Object.values(stats).sort((a,b)=>b.pts-a.pts||(b.gp-b.gc)-(a.gp-a.gc)||b.gp-a.gp||a.team.localeCompare(b.team,'pt-BR'));
    if(title)title.textContent=selectedCompetition||'CLASSIFICAÇÃO GERAL';
    if(meta)meta.textContent=[selectedSeason,ranking.length+' equipes'].filter(Boolean).join(' • ')||'TODAS AS COMPETIÇÕES';
    tbody.innerHTML='';
    if(!ranking.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=10;td.textContent='Ainda não há equipes ou partidas nesta seleção. Cadastre os confrontos e registre os resultados.';tr.appendChild(td);tbody.appendChild(tr);}
    else ranking.forEach((s,i)=>{const tr=document.createElement('tr');[i+1,s.team,s.pts,s.j,s.v,s.e,s.d,s.gp,s.gc,s.gp-s.gc].forEach(value=>{const td=document.createElement('td');td.textContent=String(value);tr.appendChild(td);});tbody.appendChild(tr);});
    [competitionSelect,seasonSelect].forEach(select=>{if(select&&!select.dataset.bound){select.dataset.bound='true';select.addEventListener('change',()=>renderizarDadosPublicosRcpv());}});
  }
  const hall=document.querySelector('#hall .hall-custom-content');
  const awards=byType('premiacoes');
  renderGroup(hall,'rcpv-hall-awards','CAMPEÕES E CONQUISTAS',awards,r=>card(r.data?.recipient||r.title,[r.data?.team,r.data?.competition,r.data?.season].filter(Boolean).join(' • '),r.data?.description||'TÍTULO REGISTRADO'));
  renderGroup(hall,'rcpv-hall-scorers','ARTILHARIA E ESTATÍSTICAS',byType('artilharia').slice().sort((a,b)=>Number(b.data?.goals||0)-Number(a.data?.goals||0)),r=>card(r.data?.name||r.title,[r.data?.team,r.data?.competition].filter(Boolean).join(' • '),'⚽ '+(r.data?.goals||0)+' gols • '+(r.data?.assists||0)+' assistências'));
  const coachTitles={};
  awards.forEach(r=>{const name=r.data?.recipient;if(!name)return;coachTitles[name]=(coachTitles[name]||0)+1;});
  const coachRanking=Object.entries(coachTitles).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'pt-BR'));
  renderGroup(hall,'rcpv-hall-coach-ranking','RANKING HISTÓRICO DE TREINADORES',coachRanking.map(([name,titles])=>({title:name,data:{titles}})),r=>card(r.title,'Treinador com '+r.data.titles+' título(s)','RANKING DE CONQUISTAS'));
  const testimonialHost=document.querySelector('#depoimentos .testimonial-grid');
  if(testimonialHost){
    const testimonials=byType('depoimentos');
    if(testimonials.length){
      testimonialHost.innerHTML='';
      testimonials.forEach(r=>{
        const article=document.createElement('article');article.className='testimonial-card';
        const copy=document.createElement('div');copy.className='testimonial-copy';
        const label=document.createElement('span');label.textContent='DEPOIMENTO • PARTICIPANTE';copy.appendChild(label);
        const quote=document.createElement('blockquote');quote.textContent='“'+(r.data?.quote||r.data?.description||'')+'”';copy.appendChild(quote);
        const name=document.createElement('b');name.textContent=r.data?.name||r.title;copy.appendChild(name);
        const meta=document.createElement('small');meta.textContent=[r.data?.team,r.data?.season].filter(Boolean).join(' • ');copy.appendChild(meta);
        if(r.data?.photo_url&&/^https?:\/\//i.test(r.data.photo_url)){
          const photo=document.createElement('img');photo.src=r.data.photo_url;photo.alt='Foto de '+(r.data?.name||r.title);photo.loading='lazy';photo.className='testimonial-photo-image';article.appendChild(photo);
        }
        article.appendChild(copy);testimonialHost.appendChild(article);
      });
    }
  }
  const newsHost=document.querySelector('#noticias .news-empty');
  if(newsHost){newsHost.innerHTML='';const news=byType('noticias');if(!news.length){const p=document.createElement('p');p.textContent='Os comunicados oficiais serão publicados aqui.';newsHost.appendChild(p);}news.forEach(r=>newsHost.appendChild(card(r.title,r.data?.description,r.data?.date||'COMUNICADO OFICIAL')));}
  const trust=document.querySelector('#confianca');
  renderGroup(trust,'rcpv-rules-live','REGRAS E REGULAMENTOS',byType('regulamentos'),r=>card(r.title,r.data?.description,r.data?.category||'REGULAMENTO'));
  renderGroup(trust,'rcpv-incidents-live','OCORRÊNCIAS E DISCIPLINA',byType('ocorrencias'),r=>card(r.title,r.data?.description,[r.data?.team,r.data?.status,r.data?.date].filter(Boolean).join(' • ')));
}


async function abrirPainelAdmin(){
  prepararJanelaAdmin();painelAdminModal.classList.add('show');
  const status=document.getElementById('adminPanelStatus');status.textContent='Validando permissões...';
  const role=await atualizarAcessoAdmin();
  if(!role){status.textContent='Acesso negado.';painelAdminModal.classList.remove('show');return;}
  document.getElementById('adminCurrentRole').textContent=role==='owner'?'OWNER / DONO DO CAMPEONATO':'ADMINISTRADOR';
  await iniciarGestaoCampeonato();
  const formArea=document.getElementById('adminFormArea');
  formArea.innerHTML=role==='owner'?`<form class="admin-form" id="addAdminForm"><strong>Adicionar administrador ou moderador</strong><label for="newAdminId">ID do usuário no Supabase</label><input id="newAdminId" required placeholder="UUID da conta"><label for="newAdminEmail">E-mail da conta</label><input id="newAdminEmail" type="email" required placeholder="email@exemplo.com"><label for="newAdminRole">Nível de acesso</label><select id="newAdminRole"><option value="admin">Administrador</option><option value="moderator">Moderador</option></select><button type="submit">Conceder acesso</button></form>`:'<p class="admin-sub">A gestão de outros administradores é exclusiva do owner.</p>';
  if(role==='owner')document.getElementById('addAdminForm').addEventListener('submit',async event=>{
    event.preventDefault();const id=document.getElementById('newAdminId').value.trim(),email=document.getElementById('newAdminEmail').value.trim(),roleToGrant=document.getElementById('newAdminRole').value;
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)){status.textContent='Informe um UUID válido.';return;}const {data:{user:loggedUser}}=await supabase.auth.getUser();if(id===loggedUser?.id){status.textContent='Sua conta owner não pode ser alterada por este formulário.';return;}
    status.textContent='Adicionando administrador...';
    const {error}=await supabase.from('admins').upsert({user_id:id,email,role:roleToGrant},{onConflict:'user_id'});
    status.textContent=error?'Não foi possível adicionar: '+error.message:(roleToGrant==='moderator'?'Moderador adicionado com sucesso.':'Administrador adicionado com sucesso.');
    if(!error){event.target.reset();await carregarListaAdmins();}
  });
  status.textContent='';await carregarListaAdmins();
}
prepararPainelAdmin();
supabase.auth.onAuthStateChange(()=>{setTimeout(()=>{atualizarAcessoAdmin();ativarEdicaoNasAbas();},0);});
atualizarAcessoAdmin();

async function prepararEditorVisual(){
 const status=document.getElementById('visualEditorAccessStatus'),select=document.getElementById('visualEditorPageSelect');
 const role=await consultarPapelAdmin().catch(()=>null);
 const allowed=['owner','admin','moderator','moderador'].includes(String(role||'').toLowerCase());
 if(!allowed){if(status)status.textContent='Acesso restrito ao dono e aos administradores autorizados.';document.getElementById('visualEditorLaunch')?.setAttribute('hidden','');return;}
 if(status)status.textContent='Acesso autorizado. Escolha uma página para começar.';
 if(select&&!select.options.length)select.innerHTML=rcpvCmsSections.map(([id,label])=>'<option value="'+id+'">'+label+'</option>').join('');
}
document.getElementById('visualEditorStart')?.addEventListener('click',async()=>{
 const role=await consultarPapelAdmin().catch(()=>null);
 if(!['owner','admin','moderator','moderador'].includes(String(role||'').toLowerCase())){alert('Acesso restrito ao dono e aos administradores.');return;}
 const id=document.getElementById('visualEditorPageSelect')?.value,section=document.querySelector('main section[data-page="'+id+'"]');
 if(!section)return;
 await carregarConteudoCms().catch(()=>{});
 const preview=document.getElementById('visualEditorPreview');
 document.getElementById('visualEditorLaunch').hidden=true;document.getElementById('visualEditorWorkspace').hidden=false;
 document.getElementById('visualEditorCurrentTitle').textContent='EDITANDO: '+(rcpvCmsSections.find(x=>x[0]===id)?.[1]||id).toUpperCase();
 section.dataset.editorWasHidden=String(section.hidden);
 rcpvEditorPlaceholder=document.createComment('posição original da página '+id);
 section.parentNode.insertBefore(rcpvEditorPlaceholder,section);preview.appendChild(section);section.hidden=false;
 await abrirEdicaoInline(section);
});
document.getElementById('visualEditorBack')?.addEventListener('click',()=>{
 if(rcpvInlineEditingSection)fecharEdicaoInline();
 document.getElementById('visualEditorWorkspace').hidden=true;document.getElementById('visualEditorLaunch').hidden=false;
});
document.querySelector('[data-page-link="editor"]')?.addEventListener('click',()=>{setTimeout(prepararEditorVisual,0);});

// Conteúdo público e edição direta nas abas.
(async()=>{await renderizarDadosPublicosRcpv().catch(error=>console.warn('Dados públicos ainda não configurados:',error.message));await carregarConteudoCms().catch(error=>console.warn('Conteúdo do site ainda não configurado:',error.message));await ativarEdicaoNasAbas();iniciarAtualizacaoTempoRealRcpv();})();


// Navegação com estado ativo e efeitos discretos de entrada (sem interferir no Editor Visual).
(function iniciarExperienciaRolagemRcpv7(){
  const nav=document.querySelector('.site-navigation');
  const links=[...document.querySelectorAll('.site-navigation [data-page-link]')];
  const atualizarNav=page=>{
    links.forEach(link=>{
      const active=link.dataset.pageLink===page;
      if(active)link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
      if(active&&nav){
        const rail=link.parentElement;
        const left=link.offsetLeft-(rail.clientWidth-link.offsetWidth)/2;
        rail.scrollTo({left:Math.max(0,left),behavior:'smooth'});
      }
    });
  };
  const paginaAtual=()=>document.querySelector('.app-page:not([hidden])')?.dataset.page||'inicio';
  atualizarNav(paginaAtual());
  links.forEach(link=>link.addEventListener('click',()=>atualizarNav(link.dataset.pageLink)));
  const atualizarSombra=()=>nav?.classList.toggle('is-scrolled',window.scrollY>12);
  window.addEventListener('scroll',atualizarSombra,{passive:true});
  atualizarSombra();

  const prepararRevelacoes=()=>{
    const activePage=document.querySelector('.app-page:not([hidden])');
    if(!activePage||activePage.closest('.visual-editor-preview'))return;
    const targets=activePage.querySelectorAll('.competition-card,.home-info-card,.people-card,.testimonial-card,.how-card,.community-features article,.table-panel,.empty-panel');
    if(!('IntersectionObserver' in window)){targets.forEach(el=>el.classList.add('is-visible'));return;}
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}
    }),{threshold:.08,rootMargin:'0px 0px -24px 0px'});
    targets.forEach((el,index)=>{
      if(el.closest('.visual-editor-preview')||el.closest('.inline-tab-editor'))return;
      el.classList.add('scroll-reveal');
      el.style.transitionDelay=(Math.min(index,5)*45)+'ms';
      observer.observe(el);
    });
  };
  document.querySelectorAll('[data-page-link]').forEach(link=>link.addEventListener('click',()=>setTimeout(prepararRevelacoes,80)));
  prepararRevelacoes();
})();

mostrarImagem();


// PAINEL ADMINISTRATIVO FLUTUANTE — acesso restrito a cargos autorizados.
(function iniciarPainelFlutuanteRCPV(){
 const root=document.getElementById('rcpvAdminFloat');
 if(!root||root.dataset.ready==='true')return;
 root.dataset.ready='true';
 const bubble=document.getElementById('rcpvAdminBubble');
 const panel=document.getElementById('rcpvAdminQuickPanel');
 const select=document.getElementById('rcpvAdminPage');
 const status=document.getElementById('rcpvAdminFloatStatus');
 const open=document.getElementById('rcpvAdminEditPage');
 const close=document.getElementById('rcpvAdminFloatClose');
 if(!bubble||!panel||!select||!open)return;
 select.innerHTML=rcpvCmsSections.map(([id,label])=>'<option value="'+id+'">'+label+'</option>').join('');
 const allowed=role=>['owner','admin','moderator','moderador'].includes(String(role||'').toLowerCase());
 const refresh=async()=>{
  const role=await consultarPapelAdmin().catch(()=>null);
  root.hidden=!allowed(role);
  if(allowed(role))status.textContent=role==='owner'?'Acesso do proprietário liberado.':'Acesso administrativo liberado.';
 };
 const saved=(()=>{try{return JSON.parse(localStorage.getItem('rcpv7_admin_float_position')||'null')}catch{return null}})();
 if(saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)){
  root.style.left=Math.max(0,Math.min(innerWidth-64,saved.x))+'px';
  root.style.top=Math.max(0,Math.min(innerHeight-64,saved.y))+'px';
  root.style.right='auto';root.style.bottom='auto';
 }
 const placePanel=()=>{
  const r=bubble.getBoundingClientRect(),w=Math.min(310,innerWidth-24);
  panel.style.width=w+'px';
  panel.style.left=Math.max(12,Math.min(innerWidth-w,r.left+r.width-w))+'px';
  panel.style.top=(r.top>245?Math.max(12,r.top-220):Math.min(innerHeight-205,r.bottom+10))+'px';
 };
 bubble.addEventListener('click',event=>{
  if(bubble.dataset.dragged==='true'){bubble.dataset.dragged='false';event.preventDefault();return;}
  const opening=panel.hidden;panel.hidden=!opening;
  bubble.setAttribute('aria-expanded',String(opening));
  if(opening)placePanel();
 });
 let dragging=false,startX=0,startY=0,originX=0,originY=0,moved=false,pointerId=null;
 bubble.addEventListener('pointerdown',event=>{
  if(event.button!==undefined&&event.button!==0)return;
  const r=root.getBoundingClientRect();dragging=true;moved=false;pointerId=event.pointerId;
  startX=event.clientX;startY=event.clientY;originX=r.left;originY=r.top;
  bubble.setPointerCapture?.(event.pointerId);event.preventDefault();
 });
 bubble.addEventListener('pointermove',event=>{
  if(!dragging||event.pointerId!==pointerId)return;
  const dx=event.clientX-startX,dy=event.clientY-startY;
  if(Math.abs(dx)+Math.abs(dy)>6)moved=true;
  if(!moved)return;
  const x=Math.max(0,Math.min(innerWidth-root.offsetWidth,originX+dx));
  const y=Math.max(0,Math.min(innerHeight-root.offsetHeight,originY+dy));
  root.style.left=x+'px';root.style.top=y+'px';root.style.right='auto';root.style.bottom='auto';
  if(!panel.hidden)placePanel();
 });
 const finish=event=>{
  if(!dragging||event.pointerId!==pointerId)return;
  dragging=false;pointerId=null;
  if(moved){bubble.dataset.dragged='true';try{localStorage.setItem('rcpv7_admin_float_position',JSON.stringify({x:root.offsetLeft,y:root.offsetTop}))}catch{}}
 };
 bubble.addEventListener('pointerup',finish);bubble.addEventListener('pointercancel',finish);
 close?.addEventListener('click',()=>{if(rcpvInlineEditingSection)fecharEdicaoInline();panel.hidden=true;bubble.setAttribute('aria-expanded','false')});
 open.addEventListener('click',async()=>{
  const role=await consultarPapelAdmin().catch(()=>null);
  if(!allowed(role)){root.hidden=true;status.textContent='Acesso não autorizado.';return;}
  const page=select.value;
  const nav=document.querySelector('[data-page-link="'+page+'"]');
  if(nav)nav.click();
  await new Promise(resolve=>setTimeout(resolve,120));
  const section=document.querySelector('main section[data-page="'+page+'"]:not([hidden])');
  if(!section){status.textContent='Não foi possível localizar esta página.';return;}
  try{
   status.textContent='Preparando editor...';
   await carregarConteudoCms();
   await abrirEdicaoInline(section);
   panel.hidden=false;bubble.setAttribute('aria-expanded','true');status.textContent='Editor ativo: selecione um item na página e personalize abaixo.';
  }catch(error){status.textContent='Não foi possível abrir o editor: '+error.message;}
 });
 window.addEventListener('resize',()=>{if(!panel.hidden)placePanel()});
 refresh();
 supabase.auth.onAuthStateChange(()=>setTimeout(refresh,0));
})();



// RCPV7 — GERADOR DE TABELA DE JOGOS (turno único / ida e volta).
(function instalarGeradorCompeticoesRCPV7(){
  const iniciarBase=iniciarGestaoCampeonato;
  iniciarGestaoCampeonato=async function(){
    await iniciarBase();
    montarGeradorCompeticoesRCPV7();
  };
  function montarGeradorCompeticoesRCPV7(){
    const area=document.getElementById('adminDataArea');
    if(!area||area.querySelector('#rcpvFixtureGenerator'))return;
    const panel=document.createElement('section');
    panel.id='rcpvFixtureGenerator';
    panel.className='rcpv-fixture-generator';
    panel.innerHTML=`
      <div class="rcpv-fixture-heading">
        <div><span>FERRAMENTA DE ORGANIZAÇÃO</span><h3>GERADOR DE CONFRONTOS</h3><p>Monte automaticamente as rodadas a partir das equipes cadastradas.</p></div>
        <b>RCPV7</b>
      </div>
      <div class="rcpv-fixture-fields">
        <label>Campeonato<select id="rcpvFixtureCompetition"><option value="">Selecione o campeonato</option></select></label>
        <label>Temporada<input id="rcpvFixtureSeason" type="text" placeholder="Ex.: Temporada 2027"></label>
        <label>Formato<select id="rcpvFixtureFormat"><option value="single">Turno único</option><option value="double">Turno e returno</option></select></label>
        <label>Data inicial<input id="rcpvFixtureDate" type="date"></label>
        <label>Intervalo entre rodadas (dias)<input id="rcpvFixtureInterval" type="number" min="1" max="30" value="1"></label>
      </div>
      <label class="rcpv-fixture-team-label" for="rcpvFixtureTeams">Equipes participantes <small>Selecione pelo menos duas equipes. Para selecionar várias no celular, toque em cada equipe.</small></label>
      <select id="rcpvFixtureTeams" multiple size="7" aria-label="Equipes participantes"></select>
      <div class="rcpv-fixture-actions"><button type="button" id="rcpvFixtureRefresh">Atualizar equipes e campeonatos</button><button type="button" id="rcpvFixturePreview">Gerar prévia dos confrontos</button><button type="button" id="rcpvFixtureSave" disabled>Publicar tabela de jogos</button></div>
      <p class="rcpv-fixture-status" id="rcpvFixtureStatus" role="status">Cadastre primeiro as equipes e o campeonato na área de registros.</p>
      <div id="rcpvFixturePreviewList" class="rcpv-fixture-preview"></div>`;
    area.prepend(panel);
    const competition=panel.querySelector('#rcpvFixtureCompetition');
    const teams=panel.querySelector('#rcpvFixtureTeams');
    const status=panel.querySelector('#rcpvFixtureStatus');
    const preview=panel.querySelector('#rcpvFixturePreviewList');
    panel.querySelector('#rcpvFixtureRefresh').addEventListener('click',async()=>{status.textContent='Atualizando cadastros...';try{await buscarRegistrosRcpv();panel.remove();montarGeradorCompeticoesRCPV7();}catch(error){status.textContent='Falha ao atualizar: '+error.message;}});
    const save=panel.querySelector('#rcpvFixtureSave');
    const records=Array.isArray(rcpvRecords)?rcpvRecords:[];
    records.filter(r=>r.record_type==='campeonatos').forEach(r=>{
      const option=document.createElement('option');option.value=r.title;option.textContent=r.title;competition.appendChild(option);
    });
    records.filter(r=>r.record_type==='temporadas').forEach(r=>{
      const d=r.data||{};
      if(d.competition){
        const option=Array.from(competition.options).find(o=>o.value===d.competition);
        if(option && d.name) option.textContent=d.competition+' — '+d.name;
      }
    });
    records.filter(r=>r.record_type==='equipes').forEach(r=>{
      const name=r.data?.name||r.title;if(!name)return;
      const option=document.createElement('option');option.value=name;option.textContent=name;teams.appendChild(option);
    });
    let generated=[];
    const makeRounds=selected=>{
      const pool=selected.slice();
      if(pool.length%2)pool.push(null);
      const size=pool.length, rounds=[];
      for(let round=0;round<size-1;round++){
        const fixtures=[];
        for(let i=0;i<size/2;i++){
          const home=pool[i],away=pool[size-1-i];
          if(home&&away)fixtures.push({home,away});
        }
        rounds.push(fixtures);
        const fixed=pool[0],rotating=pool.slice(1);
        rotating.unshift(rotating.pop());
        pool.splice(0,pool.length,fixed,...rotating);
      }
      return rounds;
    };
    panel.querySelector('#rcpvFixturePreview').addEventListener('click',()=>{
      const selected=Array.from(teams.selectedOptions).map(o=>o.value);
      const competitionName=competition.value;
      const interval=Math.max(1,Math.min(30,Number(panel.querySelector('#rcpvFixtureInterval').value)||1));
      if(!competitionName){status.textContent='Selecione um campeonato.';return;}
      if(selected.length<2){status.textContent='Selecione pelo menos duas equipes.';return;}
      if(new Set(selected).size!==selected.length){status.textContent='Há equipes repetidas na seleção.';return;}
      const rounds=makeRounds(selected);
      const format=panel.querySelector('#rcpvFixtureFormat').value;
      generated=[];
      rounds.forEach((games,index)=>games.forEach((game)=>generated.push({...game,round:index+1})));
      if(format==='double'){
        rounds.forEach((games,index)=>games.forEach(game=>generated.push({home:game.away,away:game.home,round:rounds.length+index+1})));
      }
      const start=panel.querySelector('#rcpvFixtureDate').value;
      const season=panel.querySelector('#rcpvFixtureSeason').value.trim();
      const existing=new Set(records.filter(r=>r.record_type==='partidas'&&r.data?.competition===competitionName&&(r.data?.season||'')===season).map(r=>[r.data?.round,r.data?.home,r.data?.away].join('|')));
      const intervalDate=round=>{
        if(!start)return '';
        const date=new Date(start+'T12:00:00');date.setDate(date.getDate()+(round-1)*interval);
        return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
      };
      generated=generated.map(g=>({...g,date:intervalDate(g.round),season,competition:competitionName,alreadyExists:existing.has(['Rodada '+g.round,g.home,g.away].join('|'))}));
      const fresh=generated.filter(g=>!g.alreadyExists);
      status.textContent=generated.length+' confrontos previstos em '+rounds.length*(format==='double'?2:1)+' rodadas. '+(generated.length-fresh.length)+' já cadastrados serão ignorados.';
      preview.innerHTML='<div class="rcpv-fixture-preview-head"><b>PRÉVIA DA TABELA</b><span>'+fresh.length+' novos jogos</span></div>'+generated.slice(0,18).map(g=>'<div class="rcpv-fixture-row"><small>RODADA '+g.round+'</small><strong>'+rcpvEscape(g.home)+' <i>×</i> '+rcpvEscape(g.away)+'</strong><span>'+(g.date?g.date.split('-').reverse().join('/'):'Data a definir')+(g.alreadyExists?' • JÁ CADASTRADO':'')+'</span></div>').join('')+(generated.length>18?'<p class="admin-sub">E mais '+(generated.length-18)+' confrontos...</p>':'');
      save.disabled=fresh.length===0;
      save.dataset.fresh=String(fresh.length);
    });
    save.addEventListener('click',async()=>{
      const selected=generated.filter(g=>!g.alreadyExists);
      if(!selected.length)return;
      if(!confirm('Publicar '+selected.length+' partidas de '+competition.value+'?'))return;
      save.disabled=true;status.textContent='Publicando os confrontos no Supabase...';
      const payload=selected.map(g=>({
        record_type:'partidas',
        title:g.home+' x '+g.away,
        data:{competition:g.competition,season:g.season,round:'Rodada '+g.round,date:g.date,home:g.home,away:g.away,home_score:'',away_score:'',status:'agendada',format:panel.querySelector('#rcpvFixtureFormat').value==='double'?'ida e volta':'turno único'},
        sort_order:g.round,
        updated_at:new Date().toISOString()
      }));
      const {error}=await supabase.from('site_records').insert(payload);
      if(error){status.textContent='Não foi possível publicar: '+error.message;save.disabled=false;return;}
      status.textContent='Tabela publicada! '+payload.length+' partidas foram cadastradas.';
      generated=[];preview.innerHTML='';save.disabled=true;
      panel.remove();
      await recarregarRegistrosRcpv();
      montarGeradorCompeticoesRCPV7();
    });
  }
})();


// RCPV7 — CENTRAL DE PARTIDAS E RESULTADOS
(function instalarCentralResultadosRCPV7(){
  const iniciarBase=iniciarGestaoCampeonato;
  iniciarGestaoCampeonato=async function(){
    await iniciarBase();
    await montarCentralResultadosRCPV7();
  };
  async function montarCentralResultadosRCPV7(){
    const area=document.getElementById('adminDataArea');
    if(!area||area.querySelector('#rcpvResultsManager'))return;
    try{await buscarRegistrosRcpv();}catch(error){return;}
    const panel=document.createElement('section');
    panel.id='rcpvResultsManager';
    panel.className='rcpv-results-manager';
    panel.innerHTML=`
      <div class="rcpv-results-heading"><div><span>CONTROLE DA COMPETIÇÃO</span><h3>PARTIDAS E RESULTADOS</h3><p>Atualize placares e publique os resultados oficiais.</p></div><b>RCPV7</b></div>
      <div class="rcpv-results-filters">
        <label>Campeonato<select id="rcpvResultCompetition"><option value="">Todos os campeonatos</option></select></label>
        <label>Temporada<select id="rcpvResultSeason"><option value="">Todas as temporadas</option></select></label>
        <label>Situação<select id="rcpvResultStatus"><option value="">Todas</option><option value="agendada">Agendadas</option><option value="finalizada">Finalizadas</option></select></label>
      </div>
      <p class="rcpv-results-status" id="rcpvResultsStatus" role="status">Carregando partidas...</p>
      <div id="rcpvResultsList" class="rcpv-results-list"></div>`;
    const fixture=area.querySelector('#rcpvFixtureGenerator');
    if(fixture)fixture.after(panel);else area.appendChild(panel);
    const competition=panel.querySelector('#rcpvResultCompetition');
    const season=panel.querySelector('#rcpvResultSeason');
    const statusFilter=panel.querySelector('#rcpvResultStatus');
    const list=panel.querySelector('#rcpvResultsList');
    const status=panel.querySelector('#rcpvResultsStatus');
    const escape=rcpvEscape;
    const populate=()=>{
      const oldC=competition.value,oldS=season.value;
      const all=rcpvRecords.filter(r=>r.record_type==='partidas');
      const comps=[...new Set(all.map(r=>r.data?.competition).filter(Boolean))];
      competition.innerHTML='<option value="">Todos os campeonatos</option>'+comps.map(x=>'<option value="'+escape(x)+'">'+escape(x)+'</option>').join('');
      if(comps.includes(oldC))competition.value=oldC;
      const seasons=[...new Set(all.filter(r=>!competition.value||r.data?.competition===competition.value).map(r=>r.data?.season).filter(Boolean))];
      season.innerHTML='<option value="">Todas as temporadas</option>'+seasons.map(x=>'<option value="'+escape(x)+'">'+escape(x)+'</option>').join('');
      if(seasons.includes(oldS))season.value=oldS;
    };
    const render=()=>{
      const matches=rcpvRecords.filter(r=>r.record_type==='partidas')
        .filter(r=>!competition.value||r.data?.competition===competition.value)
        .filter(r=>!season.value||r.data?.season===season.value)
        .filter(r=>!statusFilter.value||String(r.data?.status||'agendada').toLowerCase()===statusFilter.value)
        .sort((x,y)=>String(x.data?.date||'').localeCompare(String(y.data?.date||''))||String(x.data?.round||'').localeCompare(String(y.data?.round||'')));
      status.textContent=matches.length+' partida(s) nesta seleção.';
      if(!matches.length){list.innerHTML='<p class="admin-sub">Nenhuma partida encontrada. Gere a tabela ou ajuste os filtros.</p>';return;}
      list.innerHTML=matches.map(r=>{
        const d=r.data||{},finished=String(d.status||'').toLowerCase()==='finalizada';
        return '<article class="rcpv-result-card" data-match-id="'+escape(r.id)+'">'+
          '<div class="rcpv-result-card-head"><div><small>'+escape([d.competition,d.season,d.round].filter(Boolean).join(' • ')||'PARTIDA')+'</small><b>'+escape(d.home||'Mandante')+' <i>×</i> '+escape(d.away||'Visitante')+'</b></div><span class="'+(finished?'is-finished':'is-scheduled')+'">'+(finished?'FINALIZADA':'AGENDADA')+'</span></div>'+
          '<div class="rcpv-result-edit"><label>Data<input data-match-date type="date" value="'+escape(String(d.date||'').slice(0,10))+'"></label><label>'+escape(d.home||'Mandante')+'<input data-home-score type="number" min="0" step="1" inputmode="numeric" value="'+(d.home_score??'')+'"></label><label>'+escape(d.away||'Visitante')+'<input data-away-score type="number" min="0" step="1" inputmode="numeric" value="'+(d.away_score??'')+'"></label></div>'+
          '<div class="rcpv-result-actions"><button type="button" data-save-result>Finalizar e publicar</button><button type="button" data-reopen-result class="secondary">'+(finished?'Reabrir partida':'Salvar como agendada')+'</button></div></article>';
      }).join('');
      list.querySelectorAll('[data-save-result]').forEach(button=>button.addEventListener('click',async()=>{
        const card=button.closest('[data-match-id]'),record=rcpvRecords.find(r=>r.id===card.dataset.matchId);
        const hs=card.querySelector('[data-home-score]').value,as=card.querySelector('[data-away-score]').value;
        if(hs===''||as===''||!Number.isInteger(Number(hs))||!Number.isInteger(Number(as))||Number(hs)<0||Number(as)<0){status.textContent='Informe os dois placares usando números inteiros iguais ou maiores que zero.';return;}
        await updateMatch(record,{home_score:String(Number(hs)),away_score:String(Number(as)),date:card.querySelector('[data-match-date]').value,status:'finalizada'});
      }));
      list.querySelectorAll('[data-reopen-result]').forEach(button=>button.addEventListener('click',async()=>{
        const card=button.closest('[data-match-id]'),record=rcpvRecords.find(r=>r.id===card.dataset.matchId);
        await updateMatch(record,{date:card.querySelector('[data-match-date]').value,status:'agendada'});
      }));
    };
    const updateMatch=async(record,patch)=>{
      if(!record)return;
      status.textContent='Salvando alteração...';
      const data={...(record.data||{}),...patch};
      const {error}=await supabase.from('site_records').update({data,updated_at:new Date().toISOString()}).eq('id',record.id);
      if(error){status.textContent='Não foi possível salvar: '+error.message;return;}
      try{await buscarRegistrosRcpv();populate();render();await renderizarDadosPublicosRcpv();status.textContent='Partida atualizada. Classificação e resultados públicos recalculados.';}
      catch(err){status.textContent='Partida salva, mas houve falha ao atualizar a tela: '+err.message;}
    };
    [competition,season,statusFilter].forEach(select=>select.addEventListener('change',()=>{if(select===competition)populate();render();}));
    populate();render();
  }
})();
