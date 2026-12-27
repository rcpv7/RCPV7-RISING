import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const db = createClient("https://nkbgplqtcykfzdywhool.supabase.co","sb_publishable_EigqZjUKjD1cWkTn7t5s8g_NQrIjGl0");
const root = document.getElementById("rcpvTournamentApp");
if (root) {
  const tabAliases = {
    camp_visao_geral:"overview", camp_classificacao:"table", camp_jogos:"matches", camp_resultados:"results",
    camp_mata_mata:"knockout", camp_estatisticas:"stats", camp_equipes:"teams",
    camp_regulamento:"rules", camp_admin:"overview",
    visao_geral:"overview", classificacao:"table", resultados:"results", mata_mata:"knockout",
    estatisticas:"stats", equipes:"teams", regulamento:"rules", admin:"overview"
  };
  const tabSlugs = {
    overview:"camp_visao_geral", table:"camp_classificacao", matches:"camp_jogos", results:"camp_resultados",
    knockout:"camp_mata_mata", stats:"camp_estatisticas", teams:"camp_equipes",
    rules:"camp_regulamento"
  };
  const initialHash = window.location.hash.replace(/^#/, "");
  const state = { records: [], role: null, tab: tabAliases[initialHash] || "overview", competition: "", busy: false };
  function setTab(key, syncUrl = true) {
    state.tab = key;
    const slug = tabSlugs[key] || "visao_geral";
    if (syncUrl && window.location.hash !== "#" + slug) history.replaceState(null, "", window.location.pathname + window.location.search + "#" + slug);
    render();
    if (initialHash === "admin" && key === "overview") setTimeout(() => root.querySelector("#cupCreateCompetition")?.scrollIntoView({ behavior:"smooth", block:"start" }), 80);
  }
  window.addEventListener("hashchange", () => {
    const slug = window.location.hash.replace(/^#/, "");
    if (tabAliases[slug]) setTab(tabAliases[slug], false);
  });
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const rows = type => state.records.filter(r => r.record_type === type);
  const comp = id => rows("campeonatos").find(r => r.id === id);
  const teams = id => rows("equipes").filter(r => r.data?.competition_id === id);
  const matches = id => rows("partidas").filter(r => r.data?.competition_id === id).sort((a,b)=>(a.data?.round||0)-(b.data?.round||0));
  const isAdmin = () => ["owner","admin","moderator","moderador"].includes(state.role);
  const activeComp = () => comp(state.competition) || rows("campeonatos")[0];
  const status = msg => { const n=document.getElementById("rcpvCupStatus"); if(n)n.textContent=msg; const f=document.getElementById("cupFixtureFeedback"); if(f)f.textContent=msg; };
  async function load() {
    status("Sincronizando campeonatos...");
    const [records, userResult] = await Promise.all([
      db.from("site_records").select("*").in("record_type",["campeonatos","equipes","partidas","noticias"]).order("sort_order").order("created_at"),
      db.auth.getUser()
    ]);
    const user = userResult.data?.user;
    let role = {data:null,error:null};
    if (user?.id === "4910ff91-e527-422e-a7ac-4ae2a0d057c1") role.data = "owner";
    else role = await db.rpc("current_admin_role");
    if(records.error){status("Não foi possível carregar: "+records.error.message);return;}
    state.records=records.data||[];
    state.role=role.error?null:role.data;
    if(!state.competition || !comp(state.competition)) state.competition=rows("campeonatos")[0]?.id||"";
    render();
    status("Dados atualizados • sincronização online ativa");
  }
  async function insert(type,title,data) {
    const {error}=await db.from("site_records").insert({record_type:type,title,data,sort_order:Math.floor(Date.now()/1000)});
    if(error) throw error;
    await load();
  }
  async function update(record,patch,title) {
    const {error}=await db.from("site_records").update({title:title||record.title,data:{...(record.data||{}),...patch},updated_at:new Date().toISOString()}).eq("id",record.id);
    if(error) throw error;
    await load();
  }
  async function remove(record) {
    if(!confirm("Excluir este registro permanentemente?")) return;
    const {error}=await db.from("site_records").delete().eq("id",record.id);
    if(error) status("Erro ao excluir: "+error.message); else await load();
  }
  async function advanceKnockout(competitionId) {
    const all=matches(competitionId).filter(m=>m.data?.phase==="mata-mata");
    if(!all.length)return;
    const latest=Math.max(...all.map(m=>Number(m.data?.round)||1));
    const current=all.filter(m=>(Number(m.data?.round)||1)===latest);
    if(current.some(m=>m.data?.status!=="finalizada"))return;
    if(all.some(m=>(Number(m.data?.round)||1)>latest))return;
    const winners=[];
    for(const m of current){const d=m.data||{},hs=Number(d.home_score),as=Number(d.away_score);if(hs===as&&!d.winner_team_id){status("Falta definir o vencedor de uma partida empatada no mata-mata.");return;}winners.push(hs>as?d.home_team_id:as>hs?d.away_team_id:d.winner_team_id);}
    if(winners.length===1){status("Campeão definido! A competição chegou ao fim.");return;}
    const stage=winners.length===2?"Final":winners.length===4?"Semifinal":winners.length===8?"Quartas de final":winners.length===16?"Oitavas de final":"Próxima fase";
    const payload=[];for(let i=0;i<winners.length;i+=2){const home=winners[i],away=winners[i+1];if(!home||!away)continue;const ht=state.records.find(x=>x.id===home),at=state.records.find(x=>x.id===away);payload.push({record_type:"partidas",title:stage+" • "+(ht?.title||"Equipe")+" x "+(at?.title||"Equipe"),data:{competition_id:competitionId,round:latest+1,group_name:"Mata-mata",home_team_id:home,away_team_id:away,status:"agendada",phase:"mata-mata",stage,events:[]},sort_order:Math.floor(Date.now()/1000)+latest+1});}
    if(!payload.length)return;
    const {error}=await db.from("site_records").insert(payload);if(error){status("Não foi possível avançar o mata-mata: "+error.message);return;}
    await load();status(stage+" gerada automaticamente com "+payload.length+" confronto(s).");
  }
  const nav = (key,label) => '<button type="button" class="cup-tab '+(state.tab===key?'active':'')+'" data-cup-tab="'+key+'">'+label+'</button>';
  function selectCompetition() {
    return '<label class="cup-field">Competição<select id="cupCompetition">'+rows("campeonatos").map(c=>'<option value="'+c.id+'" '+(state.competition===c.id?'selected':'')+'>'+esc(c.title)+'</option>').join("")+'</select></label>';
  }
  function shell(content) {
    root.innerHTML='<div class="cup-shell"><div class="cup-hero"><div><p class="cup-eyebrow">RCPV 7 RISING • CENTRAL DE COMPETIÇÕES</p><h2>GESTÃO DE <span>CAMPEONATOS.</span></h2><p>Competições, equipes, confrontos, classificação e estatísticas em um só lugar.</p></div><div class="cup-live"><i></i> DADOS ONLINE</div></div><div class="cup-toolbar">'+selectCompetition()+'<div class="cup-tabs">'+nav("overview","Visão geral")+nav("table","Classificação")+nav("matches","Jogos")+nav("results","Resultados")+nav("teams","Equipes")+nav("knockout","Mata-mata")+nav("stats","Estatísticas")+nav("rules","Regulamento")+'</div></div><div id="cupContent">'+content+'</div><p class="cup-status" id="rcpvCupStatus" role="status"></p></div>';
    root.querySelectorAll("[data-cup-tab]").forEach(b=>b.addEventListener("click",()=>{setTab(b.dataset.cupTab);}));
    root.querySelector("#cupCompetition")?.addEventListener("change",e=>{state.competition=e.target.value;render();});
  }
  function noComp() {
    return '<div class="cup-empty"><b>NENHUMA COMPETIÇÃO CADASTRADA</b><p>O organizador pode criar a primeira competição pelo painel abaixo.</p></div>';
  }
  function adminCreate() {
    if(!isAdmin()) return "";
    return '<form class="cup-admin-form" id="cupCreateCompetition"><div><p class="cup-eyebrow">ÁREA DO ORGANIZADOR</p><h3>Criar competição</h3></div><label class="cup-field">Nome<input name="title" required placeholder="Ex.: Brasileirão Série A"></label><label class="cup-field">Temporada<input name="season" placeholder="2027"></label><label class="cup-field">Formato<select name="format"><option>Liga (pontos corridos)</option><option>Grupos + mata-mata</option><option>Mata-mata ida e volta</option><option>Mata-mata jogo único</option><option>Turno único</option></select></label><label class="cup-field">Premiação<input name="prize" placeholder="Opcional"></label><label class="cup-field cup-wide">Descrição<textarea name="description" rows="2" placeholder="Informações da competição"></textarea></label><button class="cup-primary" type="submit">Criar campeonato ↗</button></form>';
  }
  function overview() {
    const c=activeComp(); if(!c)return noComp()+adminCreate();
    const t=teams(c.id), m=matches(c.id), done=m.filter(x=>x.data?.status==="finalizada"), upcoming=m.filter(x=>x.data?.status!=="finalizada");
    return '<div class="cup-stats"><article><small>EQUIPES</small><b>'+t.filter(x=>x.data?.approved!==false).length+'</b></article><article><small>PARTIDAS</small><b>'+m.length+'</b></article><article><small>FINALIZADAS</small><b>'+done.length+'</b></article><article><small>AGENDADAS</small><b>'+upcoming.length+'</b></article></div><div class="cup-overview-grid"><article class="cup-panel cup-feature"><p class="cup-eyebrow">'+esc(c.data?.season||"TEMPORADA RCPV7")+'</p><h3>'+esc(c.title)+'</h3><p>'+esc(c.data?.description||"A disputa oficial da RCPV 7 Rising.")+'</p><div class="cup-meta"><span>'+esc(c.data?.format||"Formato a definir")+'</span><span>Premiação: '+esc(c.data?.prize||"A definir")+'</span><span>Status: '+esc(c.data?.status||"Em andamento")+'</span></div></article><article class="cup-panel"><p class="cup-eyebrow">PRÓXIMOS CONFRONTOS</p>'+(upcoming.slice(0,4).map(matchCard).join("")||'<p class="cup-muted">Nenhum jogo agendado.</p>')+'</article></div>'+adminCreate();
  }
  function matchCard(m) {
    const d=m.data||{}, home=state.records.find(x=>x.id===d.home_team_id), away=state.records.find(x=>x.id===d.away_team_id);
    const hs=d.home_score,as=d.away_score,final=d.status==="finalizada";
    return '<div class="cup-match"><small>RODADA '+esc(d.round||1)+' • GRUPO '+esc(d.group_name||"A")+'</small><b>'+esc(home?.title||"Equipe")+' <em>'+(final?(hs+" × "+as):"VS")+'</em> '+esc(away?.title||"Equipe")+'</b><span>'+esc(d.status||"Agendada")+(d.wo?" • W.O.":"")+'</span></div>';
  }
  function tableData() {
    const c=activeComp();if(!c)return noComp();
    const t=teams(c.id).filter(x=>x.data?.approved!==false), ms=matches(c.id).filter(x=>x.data?.status==="finalizada"), allMatches=matches(c.id), groupNames=[...new Set(allMatches.filter(m=>m.data?.phase==="grupos").map(m=>m.data?.group_name||"A"))].sort();
    const buildStats=(pool,group)=>pool.map(team=>{const s={team,pts:0,j:0,v:0,e:0,d:0,gp:0,gc:0};ms.filter(m=>!group||m.data?.group_name===group).forEach(m=>{const x=m.data||{};if(x.home_team_id!==team.id&&x.away_team_id!==team.id)return;const home=x.home_team_id===team.id,gf=Number(home?x.home_score:x.away_score)||0,ga=Number(home?x.away_score:x.home_score)||0;s.j++;s.gp+=gf;s.gc+=ga;if(gf>ga){s.v++;s.pts+=3}else if(gf===ga){s.e++;s.pts++}else s.d++;});s.sg=s.gp-s.gc;return s;}).sort((a,b)=>b.pts-a.pts||b.sg-a.sg||b.gp-a.gp);
    const groups=groupNames.length?groupNames:[null],sections=groups.map(g=>{const pool=g?t.filter(team=>allMatches.some(m=>m.data?.group_name===g&&(m.data?.home_team_id===team.id||m.data?.away_team_id===team.id))):t,stats=buildStats(pool,g);return '<div class="cup-panel"><div class="cup-panel-head"><div><p class="cup-eyebrow">DESEMPENHO OFICIAL</p><h3>'+(g?'Grupo '+esc(g):'Classificação geral')+'</h3></div><span>'+stats.length+' equipes</span></div><div class="cup-table-wrap"><table class="cup-table"><thead><tr><th>#</th><th>Equipe</th><th>PTS</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>SG</th></tr></thead><tbody>'+(stats.map((x,i)=>'<tr><td>'+(i+1)+'</td><td><b>'+esc(x.team.title)+'</b><small>'+esc(x.team.data?.manager||"")+'</small></td><td><strong>'+x.pts+'</strong></td><td>'+x.j+'</td><td>'+x.v+'</td><td>'+x.e+'</td><td>'+x.d+'</td><td>'+x.gp+'</td><td>'+x.gc+'</td><td>'+x.sg+'</td></tr>').join("")||'<tr><td colspan="10">Aguardando resultados.</td></tr>')+'</tbody></table></div></div>';}).join("");
    return sections||'<div class="cup-empty">Cadastre equipes e resultados para gerar a tabela.</div>';
  }
  function matchesView() {
    const c=activeComp();if(!c)return noComp();
    const list=matches(c.id), approved=teams(c.id).filter(t=>t.data?.approved!==false), opts=approved.map(t=>'<option value="'+t.id+'">'+esc(t.title)+'</option>').join("");
    const generator=isAdmin()?'<form class="cup-admin-form" id="cupGenerateFixtures"><div><p class="cup-eyebrow">TABELA AUTOMÁTICA</p><h3>Gerar calendário da competição</h3><small>Equipes aprovadas: '+approved.length+' • Jogos já cadastrados: '+list.filter(m=>m.data?.phase!=="mata-mata").length+'</small><p id="cupFixtureFeedback" class="cup-muted" aria-live="polite"></p></div><label class="cup-field">Formato<select name="group_mode"><option value="league">Liga única</option><option value="groups">Fase de grupos</option></select></label><label class="cup-field">Quantidade de grupos<select name="group_count"><option value="2">2 grupos</option><option value="4" selected>4 grupos</option><option value="8">8 grupos</option></select></label><label class="cup-field">Classificados por grupo<select name="qualifiers"><option value="1">1 equipe</option><option value="2" selected>2 equipes</option><option value="4">4 equipes</option></select></label><label class="cup-field">Turnos<select name="legs"><option value="1">Turno único</option><option value="2">Turno e returno</option></select></label><button class="cup-primary" type="submit">Gerar calendário completo</button></form>':'';
    const creator=isAdmin()?'<form class="cup-admin-form" id="cupCreateMatch"><div><p class="cup-eyebrow">ORGANIZAÇÃO</p><h3>Adicionar confronto manual</h3></div><label class="cup-field">Rodada<input name="round" type="number" min="1" value="1" required></label><label class="cup-field">Grupo<input name="group_name" value="A"></label><label class="cup-field">Mandante<select name="home_team_id" required>'+opts+'</select></label><label class="cup-field">Visitante<select name="away_team_id" required>'+opts+'</select></label><label class="cup-field">Fase<select name="phase"><option value="liga">Liga / grupos</option><option value="mata-mata">Mata-mata</option></select></label><button class="cup-primary" type="submit">Criar partida</button></form>':'';
    return generator+creator+'<div class="cup-match-list">'+(list.map(m=>{const d=m.data||{}, home=state.records.find(x=>x.id===d.home_team_id),away=state.records.find(x=>x.id===d.away_team_id),final=d.status==="finalizada";return '<article class="cup-panel cup-match-row"><div><small>RODADA '+esc(d.round||1)+' • GRUPO '+esc(d.group_name||"A")+'</small><h3>'+esc(home?.title||"Equipe")+' <em>'+(final?(d.home_score+" × "+d.away_score):"VS")+'</em> '+esc(away?.title||"Equipe")+'</h3><p>'+(final?"Resultado registrado":"Confronto da rodada")+'</p></div></article>';}).join("")||'<div class="cup-empty">Nenhum confronto cadastrado.</div>')+'</div>';
  }
  function resultsView() {
    const c=activeComp();if(!c)return noComp();
    const list=matches(c.id);
    return '<div class="cup-panel"><div class="cup-panel-head"><div><p class="cup-eyebrow">CONTROLE DA COMPETIÇÃO</p><h3>Resultados das partidas</h3><p class="cup-muted">Registre ou atualize os placares. Não é necessário informar data ou horário.</p></div><span>'+list.filter(m=>m.data?.status==="finalizada").length+' / '+list.length+' finalizadas</span></div></div><div class="cup-match-list">'+(list.map(m=>{const d=m.data||{},home=state.records.find(x=>x.id===d.home_team_id),away=state.records.find(x=>x.id===d.away_team_id),final=d.status==="finalizada";return '<article class="cup-panel cup-match-row" data-match="'+m.id+'"><div><small>RODADA '+esc(d.round||1)+' • '+esc(d.group_name||"A")+'</small><h3>'+esc(home?.title||"Equipe")+' <em>'+(final?(d.home_score+" × "+d.away_score):"VS")+'</em> '+esc(away?.title||"Equipe")+'</h3><p>'+(final?"Placar salvo":"Aguardando resultado")+'</p></div>'+(isAdmin()?'<div class="cup-score-editor"><label>Casa<input data-home type="number" min="0" value="'+(d.home_score??"")+'"></label><label>Fora<input data-away type="number" min="0" value="'+(d.away_score??"")+'"></label>'+(d.phase==="mata-mata"?'<label>Vencedor em caso de empate<select data-winner><option value="">Selecione se houver empate</option><option value="'+d.home_team_id+'" '+(d.winner_team_id===d.home_team_id?"selected":"")+'>'+esc(home?.title||"Mandante")+'</option><option value="'+d.away_team_id+'" '+(d.winner_team_id===d.away_team_id?"selected":"")+'>'+esc(away?.title||"Visitante")+'</option></select></label>':'')+'<label class="cup-check"><input data-wo type="checkbox" '+(d.wo?"checked":"")+'> W.O.</label><button type="button" data-save-match>Salvar resultado</button><button type="button" class="cup-danger" data-delete-match>Excluir partida</button></div>':'')+'</article>';}).join("")||'<div class="cup-empty">Nenhuma partida cadastrada para lançar resultados.</div>')+'</div>';
  }
  function teamsView() {
    const c=activeComp();if(!c)return noComp();
    const list=teams(c.id);
    return '<div class="cup-panel"><div class="cup-panel-head"><div><p class="cup-eyebrow">INSCRIÇÕES E PARTICIPANTES</p><h3>Equipes inscritas</h3></div><span>'+list.length+' inscrições</span></div><div class="cup-team-grid">'+(list.map(t=>'<article class="cup-team"><span>'+(t.data?.badge||"⚽")+'</span><div><b>'+esc(t.title)+'</b><small>'+esc(t.data?.manager||"Treinador não informado")+' • '+esc(t.data?.base_team||"")+'</small><small class="'+(t.data?.approved===false?"pending":"approved")+'">'+(t.data?.approved===false?"Aguardando aprovação":"Inscrição aprovada")+'</small></div>'+(isAdmin()?'<div class="cup-team-actions">'+(t.data?.approved===false?'<button data-approve="'+t.id+'">Aprovar</button>':"")+'<button class="cup-danger" data-delete-team="'+t.id+'">Excluir</button></div>':'')+'</article>').join("")||'<p class="cup-muted">Nenhuma equipe cadastrada.</p>')+'</div></div><form class="cup-admin-form" id="cupRegisterTeam"><div><p class="cup-eyebrow">PARTICIPE DA DISPUTA</p><h3>Inscrever equipe</h3></div><label class="cup-field">Nome da equipe<input name="title" required maxlength="60"></label><label class="cup-field">Treinador<input name="manager" required></label><label class="cup-field">ID Konami<input name="konami_id" required></label><label class="cup-field">Clube base<input name="base_team"></label><button class="cup-primary" type="submit">Enviar inscrição</button><small>A inscrição ficará pendente até a aprovação da organização.</small></form>';
  }
  function knockoutView() {
    const c=activeComp();if(!c)return noComp();
    const list=matches(c.id).filter(m=>m.data?.phase==="mata-mata");
    const hasGroups=matches(c.id).some(m=>m.data?.phase==="grupos");
    const setup=isAdmin()&&hasGroups?'<form class="cup-admin-form" id="cupGenerateKnockout"><div><p class="cup-eyebrow">CLASSIFICAÇÃO AUTOMÁTICA</p><h3>Gerar chaveamento</h3><p class="cup-muted">Usa os resultados finalizados e classifica os melhores de cada grupo. Só gera se ainda não houver mata-mata cadastrado.</p></div><label class="cup-field">Classificados por grupo<select name="qualifiers"><option value="1">1 por grupo</option><option value="2" selected>2 por grupo</option><option value="4">4 por grupo</option></select></label><button class="cup-primary" type="submit">Gerar quartas / semifinais / final</button></form>':'';
    return setup+'<div class="cup-panel"><p class="cup-eyebrow">FASE ELIMINATÓRIA</p><h3>Chaveamento</h3><div class="cup-match-list">'+(list.map(matchCard).join("")||'<p class="cup-muted">O chaveamento aparecerá aqui após a conclusão da fase de grupos e a geração automática.</p>')+'</div></div>';
  }
  function statsView() {
    const c=activeComp();if(!c)return noComp();
    const goals={};matches(c.id).forEach(m=>(m.data?.events||[]).forEach(e=>{if(e.type==="goal"){const k=e.player||"Desconhecido";goals[k]=(goals[k]||0)+1;}}));
    const list=Object.entries(goals).sort((a,b)=>b[1]-a[1]);
    return '<div class="cup-panel"><p class="cup-eyebrow">NÚMEROS DA TEMPORADA</p><h3>Artilharia</h3><div class="cup-scorers">'+(list.map((x,i)=>'<div><b>'+(i+1)+'</b><span>'+esc(x[0])+'</span><strong>'+x[1]+' gols</strong></div>').join("")||'<p class="cup-muted">Os gols serão contabilizados quando eventos forem registrados nas súmulas.</p>')+'</div><p class="cup-muted">Os eventos individuais podem ser incluídos na súmula pelo organizador em uma próxima etapa de atualização do registro da partida.</p></div>';
  }
  function rulesView() {
    const c=activeComp();if(!c)return noComp();
    return '<div class="cup-panel"><p class="cup-eyebrow">REGRAS DA COMPETIÇÃO</p><h3>Regulamento</h3><p>'+esc(c.data?.rules||"O regulamento será publicado pela organização da RCPV 7 Rising.")+'</p></div>';
  }
  function render() {
    const c=activeComp();let content="";
    if(state.tab==="overview")content=overview();
    if(state.tab==="table")content=tableData();
    if(state.tab==="matches")content=matchesView();
    if(state.tab==="results")content=resultsView();
    if(state.tab==="teams")content=teamsView();
    if(state.tab==="knockout")content=knockoutView();
    if(state.tab==="stats")content=statsView();
    if(state.tab==="rules")content=rulesView();
    shell(content);
    root.querySelector("#cupCreateCompetition")?.addEventListener("submit",async e=>{e.preventDefault();const f=new FormData(e.currentTarget);try{await insert("campeonatos",f.get("title"),{season:f.get("season"),format:f.get("format"),prize:f.get("prize"),description:f.get("description"),status:"Em andamento"});state.tab="overview";}catch(err){status("Erro ao criar: "+err.message);}});
    root.querySelector("#cupRegisterTeam")?.addEventListener("submit",async e=>{e.preventDefault();const f=new FormData(e.currentTarget);try{const {data:{user},error:authError}=await db.auth.getUser();if(authError)throw authError;if(!user){status("Entre na sua conta para inscrever uma equipe.");return;}await insert("equipes",f.get("title"),{competition_id:state.competition,manager:f.get("manager"),konami_id:f.get("konami_id"),base_team:f.get("base_team"),approved:false,badge:"⚽",submitted_by:user.id,submitted_at:new Date().toISOString()});e.currentTarget.reset();status("Inscrição enviada. Aguarde a aprovação da organização.");}catch(err){status("Não foi possível inscrever: "+err.message);}});
    root.querySelector("#cupGenerateFixtures")?.addEventListener("submit",async e=>{
      e.preventDefault();const form=e.currentTarget,button=form.querySelector("button[type=submit]"),f=new FormData(form),pool=teams(state.competition).filter(t=>t.data?.approved!==false),existing=matches(state.competition).filter(m=>m.data?.phase!=="mata-mata");
      if(pool.length<2){status("A geração não começou: são necessárias pelo menos duas equipes aprovadas nesta competição. Equipes aprovadas encontradas: "+pool.length+".");return;}
      if(existing.length){status("A geração foi bloqueada para proteger os dados: já existem "+existing.length+" jogos de liga nesta competição. Não apaguei nem alterei esses jogos.");return;}
      const legs=Number(f.get("legs"))===2?2:1,groupMode=f.get("group_mode")==="groups",groupCount=groupMode?Math.min(Number(f.get("group_count"))||2,pool.length):1;
      if(groupMode&&pool.length<groupCount*2){status("Para esse formato, cada grupo precisa ter pelo menos duas equipes. Reduza a quantidade de grupos.");return;}
      const groups=Array.from({length:groupCount},(_,i)=>({name:String.fromCharCode(65+i),teams:[]}));
      pool.forEach((team,i)=>groups[i%groupCount].teams.push(team));
      const all=[];
      groups.forEach(group=>{
        const rotation=group.teams.slice();if(rotation.length%2===1)rotation.push(null);
        const size=rotation.length,rounds=size-1,fixtures=[];
        for(let round=0;round<rounds;round++){for(let i=0;i<size/2;i++){const a=rotation[i],b=rotation[size-1-i];if(!a||!b)continue;const flip=(round+i)%2===1,home=flip?b:a,away=flip?a:b;fixtures.push({round:round+1,home_team_id:home.id,away_team_id:away.id,group_name:group.name});}rotation.splice(1,0,rotation.pop());}
        all.push(...fixtures);
        if(legs===2)fixtures.forEach(x=>all.push({round:x.round+rounds,home_team_id:x.away_team_id,away_team_id:x.home_team_id,group_name:group.name}));
      });
      const payload=all.map(x=>({record_type:"partidas",title:"Confronto da rodada "+x.round+" • Grupo "+x.group_name,data:{competition_id:state.competition,round:x.round,group_name:x.group_name,home_team_id:x.home_team_id,away_team_id:x.away_team_id,status:"agendada",phase:groupMode?"grupos":"liga",events:[]},sort_order:Math.floor(Date.now()/1000)+x.round}));
      if(button){button.disabled=true;button.textContent="Gerando calendário...";}status("Gerando "+payload.length+" partidas. Aguarde a confirmação do banco de dados.");
      try{const {error}=await db.from("site_records").insert(payload);if(error)throw error;state.tab="matches";await load();status("Calendário criado: "+payload.length+" partidas distribuídas em "+groupCount+" grupo(s).");}
      catch(err){status("Falha ao gerar calendário: "+(err?.message||String(err)));}
      finally{if(button){button.disabled=false;button.textContent="Gerar calendário completo";}}
    });
    root.querySelector("#cupGenerateKnockout")?.addEventListener("submit",async e=>{
      e.preventDefault();const c=activeComp(),f=new FormData(e.currentTarget),qualifiers=Number(f.get("qualifiers"))||2,all=matches(c.id);
      if(all.some(m=>m.data?.phase==="mata-mata")){status("O chaveamento já existe. Não dupliquei nem alterei as partidas eliminatórias.");return;}
      const groupNames=[...new Set(all.filter(m=>m.data?.phase==="grupos").map(m=>m.data?.group_name||"A"))].sort();
      if(groupNames.length<2){status("São necessários pelo menos dois grupos para gerar o mata-mata.");return;}
      const groupMatches=all.filter(m=>m.data?.phase==="grupos");
      if(!groupMatches.length||groupMatches.some(m=>m.data?.status!=="finalizada")){status("Finalize todos os jogos da fase de grupos antes de gerar o mata-mata.");return;}
      const finished=groupMatches;
      const groupStats=groupNames.map(group=>{
        const pool=teams(c.id).filter(t=>all.some(m=>m.data?.phase==="grupos"&&m.data?.group_name===group&&(m.data?.home_team_id===t.id||m.data?.away_team_id===t.id)));
        const table=pool.map(team=>{const x={team,pts:0,sg:0,gp:0};finished.filter(m=>m.data?.group_name===group).forEach(m=>{const d=m.data;if(d.home_team_id!==team.id&&d.away_team_id!==team.id)return;const home=d.home_team_id===team.id,gf=Number(home?d.home_score:d.away_score)||0,ga=Number(home?d.away_score:d.home_score)||0;x.gp+=gf;x.sg+=gf-ga;if(gf>ga)x.pts+=3;else if(gf===ga)x.pts++;});return x;}).sort((a,b)=>b.pts-a.pts||b.sg-a.sg||b.gp-a.gp);
        return {group,table};
      });
      if(groupStats.some(g=>g.table.length<qualifiers)){status("Algum grupo não tem equipes suficientes para o número de classificados escolhido.");return;}
      if(finished.length===0){status("Registre pelo menos os resultados da fase de grupos antes de classificar.");return;}
      const entrants=[];for(let place=0;place<qualifiers;place++)groupStats.forEach(g=>{if(g.table[place])entrants.push({...g.table[place],group:g.group,place:place+1});});
      let size=2;while(size<entrants.length)size*=2;
      if(entrants.length<2){status("Não há equipes suficientes para montar o chaveamento.");return;}
      const seeded=entrants.slice();while(seeded.length<size)seeded.push(null);
      const roundLabel=size===2?"Final":size===4?"Semifinal":size===8?"Quartas de final":size===16?"Oitavas de final":"Fase eliminatória";
      const payload=[];for(let i=0;i<size/2;i++){const home=seeded[i],away=seeded[size-1-i];if(!home||!away)continue;payload.push({record_type:"partidas",title:roundLabel+" • "+home.team.title+" x "+away.team.title,data:{competition_id:c.id,round:1,group_name:"Mata-mata",home_team_id:home.team.id,away_team_id:away.team.id,status:"agendada",phase:"mata-mata",stage:roundLabel,seed_home:home.place,seed_away:away.place,events:[]},sort_order:Math.floor(Date.now()/1000)+i});}
      if(!payload.length){status("Não foi possível montar confrontos com os classificados disponíveis.");return;}
      const {error}=await db.from("site_records").insert(payload);if(error){status("Falha ao gerar chaveamento: "+error.message);return;}
      state.tab="knockout";await load();status("Chaveamento inicial criado com "+payload.length+" confronto(s).");
    });
    root.querySelector("#cupCreateMatch")?.addEventListener("submit",async e=>{e.preventDefault();const f=new FormData(e.currentTarget);if(f.get("home_team_id")===f.get("away_team_id")){status("Escolha equipes diferentes.");return;}try{await insert("partidas", "Confronto da rodada "+f.get("round"),{competition_id:state.competition,round:Number(f.get("round")),group_name:f.get("group_name"),home_team_id:f.get("home_team_id"),away_team_id:f.get("away_team_id"),status:"agendada",phase:f.get("phase"),events:[]});state.tab="matches";}catch(err){status("Erro ao criar partida: "+err.message);}});
    root.querySelectorAll("[data-save-match]").forEach(b=>b.addEventListener("click",async()=>{const card=b.closest("[data-match]"),r=state.records.find(x=>x.id===card.dataset.match),hs=card.querySelector("[data-home]").value,as=card.querySelector("[data-away]").value,winner=card.querySelector("[data-winner]")?.value||null;if(hs===""||as===""||Number(hs)<0||Number(as)<0){status("Informe os dois placares.");return;}if(r.data?.phase==="mata-mata"&&Number(hs)===Number(as)&&!winner){status("Em caso de empate no mata-mata, selecione quem avançou.");return;}try{await update(r,{home_score:Number(hs),away_score:Number(as),wo:card.querySelector("[data-wo]").checked,status:"finalizada",...(winner?{winner_team_id:winner}:{})});if(r.data?.phase==="mata-mata")await advanceKnockout(r.data.competition_id);state.tab="results";render();}catch(err){status("Erro ao salvar placar: "+err.message);}}));
    root.querySelectorAll("[data-delete-match]").forEach(b=>b.addEventListener("click",()=>remove(state.records.find(x=>x.id===b.closest("[data-match]").dataset.match))));
    root.querySelectorAll("[data-approve]").forEach(b=>b.addEventListener("click",async()=>{const r=state.records.find(x=>x.id===b.dataset.approve);try{await update(r,{approved:true});state.tab="teams";}catch(err){status("Erro: "+err.message);}}));
    root.querySelectorAll("[data-delete-team]").forEach(b=>b.addEventListener("click",()=>remove(state.records.find(x=>x.id===b.dataset.deleteTeam))));
  }
  if(isAdmin()) root.classList.add("cup-admin");
  load().catch(e=>status("Falha ao iniciar o módulo: "+e.message));
  db.channel("rcpv7-campeonatos-live").on("postgres_changes",{event:"*",schema:"public",table:"site_records"},payload=>{if(["campeonatos","equipes","partidas"].includes(payload.new?.record_type)||["campeonatos","equipes","partidas"].includes(payload.old?.record_type))load();}).subscribe();
}
