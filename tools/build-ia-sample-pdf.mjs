#!/usr/bin/env node
/**
 * Gera a amostra gratuita oficial em PDF (`site/downloads/IA-na-Pratica-Amostra.pdf`)
 * contendo exclusivamente: capa da amostra, expediente editorial, manifesto,
 * introdução completa ("A IA não precisa ser complicada") e mapa dos 10 módulos.
 * Zero capítulos pagos (1-10) ou biblioteca paga de 50 prompts.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const STYLE_PATH = path.join(ROOT_DIR, 'ebooks', 'ia-na-pratica', 'assets', 'style.css');
const COVER_IMG_PATH = path.join(ROOT_DIR, 'site', 'assets', 'img', 'ebook-ia-na-pratica.png');
const OUT_PDF_PATH = path.join(ROOT_DIR, 'site', 'downloads', 'IA-na-Pratica-Amostra.pdf');

function findBrowserExe() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ].filter(Boolean);
  for (const exe of candidates) {
    if (fs.existsSync(exe)) return exe;
  }
  throw new Error('Nenhum navegador Chromium/Edge headless encontrado para gerar o PDF.');
}

function main() {
  const cssContent = fs.readFileSync(STYLE_PATH, 'utf8');
  let coverDataUri = '';
  if (fs.existsSync(COVER_IMG_PATH)) {
    const imgB64 = fs.readFileSync(COVER_IMG_PATH).toString('base64');
    coverDataUri = 'data:image/png;base64,' + imgB64;
  }

  const coverThumbHtml = coverDataUri
    ? `<div style="margin:18px 0 6px"><img src="${coverDataUri}" alt="Capa IA na Prática" style="width:175px;border-radius:10px;border:1px solid rgba(165,180,252,0.45);box-shadow:0 16px 36px rgba(0,0,0,0.45)" /></div>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Amostra Gratuita — IA na Prática (HOKAGE22B)</title>
  <style>
${cssContent}
    .sample-pill {
      display: inline-block;
      background: rgba(245, 158, 11, 0.18);
      border: 1px solid rgba(251, 191, 36, 0.55);
      color: #FDE68A;
      font-size: 8.5pt;
      font-weight: 700;
      letter-spacing: 1px;
      text-transform: uppercase;
      padding: 5px 12px;
      border-radius: 999px;
      margin-bottom: 12px;
    }
    .sample-box {
      background: #F8FAFC;
      border: 1px solid #CBD5E1;
      border-left: 4px solid #4F46E5;
      border-radius: 8px;
      padding: 12px 16px;
      margin: 14px 0;
    }
    .sample-cta {
      background: linear-gradient(135deg, #0F172A, #1E1B4B);
      color: #FFFFFF;
      border-radius: 10px;
      padding: 18px 20px;
      margin-top: 22px;
      page-break-inside: avoid;
    }
    .sample-cta h3 {
      color: #FDE68A;
      margin: 0 0 8px 0;
      font-size: 13pt;
    }
    .sample-cta p {
      color: #E2E8F0;
      margin: 0 0 8px 0;
      font-size: 9.8pt;
    }
    .sample-cta a {
      color: #93C5FD;
      font-weight: 700;
      text-decoration: underline;
    }
  </style>
</head>
<body>
  <section class="cover">
    <div class="cover-header">
      <div class="sample-pill">Amostra Gratuita Oficial · Hokage22b.com</div>
      <div class="cover-badge">Edição Definitiva · 293 Páginas (Versão Completa)</div>
      <h1 style="font-size:30pt;line-height:1.12;margin:14px 0 10px 0;color:#FFFFFF">IA na Prática</h1>
      <p style="font-size:13pt;color:#CBD5E1;margin:0;max-width:460px;line-height:1.45">
        Transforme a Inteligência Artificial no Seu Assistente Pessoal — Abertura, Manifesto, Introdução Completa e Mapa dos 10 Módulos
      </p>
      ${coverThumbHtml}
    </div>
    <div style="z-index:2;border-top:1px solid rgba(255,255,255,0.16);padding-top:14px;font-size:9pt;color:#94A3B8">
      <strong style="color:#FFFFFF">HOKAGE22B · Isar Loiola (@hokage22b)</strong><br />
      Leitura gratuita de avaliação editorial. Edição completa disponível em <strong style="color:#FDE68A">https://hokage22b.com/ia-na-pratica</strong>
    </div>
  </section>

  <main style="padding: 4mm 0;">
    <h2>Expediente Editorial e Nota de Responsabilidade</h2>
    <div class="sample-box">
      <p style="margin:0 0 6px 0"><strong>Coordenação Geral e Conteúdo:</strong> Equipe Editorial e Tecnológica Hokage22b.com</p>
      <p style="margin:0 0 6px 0"><strong>Revisão Técnica e Cibersegurança:</strong> Especialistas em Infraestrutura e Segurança da Informação</p>
      <p style="margin:0 0 6px 0"><strong>Edição Completa:</strong> 293 páginas em PDF e EPUB · 10 Módulos + Projeto Final + Biblioteca de 50 Prompts + Bônus Checklist</p>
      <p style="margin:0;color:#475569;font-size:9pt">
        <strong>Nota de Responsabilidade:</strong> Este livro possui finalidade exclusivamente educativa e formativa. O uso de ferramentas de inteligência artificial deve observar a legislação vigente, os termos de serviço dos provedores, os princípios éticos da segurança da informação e a proteção da privacidade (Lei Geral de Proteção de Dados — LGPD). A inteligência artificial não substitui pareceres e decisões de profissionais certificados em medicina, direito, contabilidade e auditoria de segurança.
      </p>
    </div>

    <h2>Manifesto HOKAGE22B: A Tecnologia a Serviço da Autonomia</h2>
    <p>
      Vivemos em um período de aceleração sem precedentes na história humana. Em poucos anos, a inteligência artificial generativa deixou de ser um conceito reservado a laboratórios acadêmicos e tornou-se um fenômeno cotidiano. No entanto, o excesso de informações gerou dois extremos prejudiciais:
    </p>
    <ol>
      <li><strong>O deslumbramento cego:</strong> a crença irreal de que a IA resolverá magicamente todos os problemas, enriquecerá pessoas da noite para o dia ou substituirá o esforço cognitivo humano.</li>
      <li><strong>O ceticismo paralisante:</strong> o receio de que a tecnologia seja excessivamente complexa, arriscada ou reservada apenas a engenheiros de software.</li>
    </ol>
    <p>
      O propósito deste livro e da marca <strong>Hokage22b.com</strong> é romper com ambos os extremos. A inteligência artificial não é mágica, nem é um mistério inacessível: ela é uma infraestrutura de ampliação cognitiva. Quando você aprende a formular problemas com precisão, a fornecer o contexto adequado e a auditar criticamente cada resultado, a IA deixa de ser uma curiosidade dispersiva e se torna o assistente mais capacitado, paciente e produtivo que você já conheceu.
    </p>
    <p>Bem-vindo a uma jornada de aprendizado fundamentada na prática, na clareza e no respeito à inteligência humana.</p>

    <h2>Introdução — A IA não precisa ser complicada</h2>

    <h3>1. A Transformação da Inteligência Artificial na Sociedade</h3>
    <p>
      Ao longo dos últimos séculos, a humanidade desenvolveu ferramentas para amplificar suas capacidades físicas: a máquina a vapor multiplicou a força motriz; os veículos revolucionaram o transporte; os computadores tradicionais automatizaram cálculos matemáticos e o armazenamento de registros.
    </p>
    <p>
      A inteligência artificial generativa inaugura uma nova fronteira: a amplificação das capacidades linguísticas, analíticas e de raciocínio contextual. Hoje, pequenos empresários competem com estruturas maiores porque utilizam assistentes para redigir propostas, programadores desenvolvem softwares com maior velocidade, estudantes contam com tutores individuais disponíveis 24 horas por dia e profissionais comuns executam análises de dados que antes demandavam dias de trabalho braçal.
    </p>

    <h3>2. O que é Inteligência Artificial Generativa?</h3>
    <p>
      Diferente da inteligência artificial tradicional — que era prioritariamente descritiva ou preditiva (como algoritmos que classificavam fotos ou recomendavam filmes) —, a <strong>IA Generativa</strong> é capaz de produzir novos conteúdos originais: textos coesos, códigos de computador, resumos executivos, traduções contextuais, ilustrações, matrizes de decisão e planos estratégicos a partir das diretrizes recebidas.
    </p>

    <h3>3. Como Ferramentas como ChatGPT, Gemini e Claude Funcionam em Termos Gerais</h3>
    <div class="sample-box">
      <em>Pense na IA generativa como um leitor hipermnésico que estudou centenas de bilhões de páginas de livros, artigos, diálogos, códigos e manuais técnicos de todo o mundo. Ao longo dessa leitura colossal, ele não apenas decorou palavras, mas mapeou profundamente as relações lógicas, sintáticas e semânticas entre os conceitos.</em>
    </div>
    <p>
      Quando você digita uma mensagem para o ChatGPT (OpenAI), Gemini (Google) ou Claude (Anthropic), a ferramenta não está "pensando" como uma mente biológica consciente. Ela está calculando, com base em probabilidades estatísticas e estruturas matemáticas altamente refinadas chamadas redes neurais profundas (arquitetura Transformer), qual é a sequência de palavras mais pertinente, útil e lógica para responder à sua solicitação.
    </p>

    <h3>4. O que São Modelos de Linguagem (LLMs)?</h3>
    <p>A sigla <strong>LLM</strong> significa <em>Large Language Model</em> (Grande Modelo de Linguagem):</p>
    <ul>
      <li><strong>Grande (<em>Large</em>):</strong> refere-se tanto ao volume monumental de dados de treinamento quanto aos bilhões de parâmetros (pesos matemáticos internos) que compõem o modelo.</li>
      <li><strong>Linguagem (<em>Language</em>):</strong> indica que o modelo foi treinado para interpretar e gerar símbolos linguísticos humanos e computacionais (como português, inglês, Python, SQL, etc.).</li>
      <li><strong>Modelo (<em>Model</em>):</strong> é uma representação computacional abstrata do conhecimento e das conexões lógicas entre ideias.</li>
    </ul>

    <h3>5. Como a IA Interpreta Perguntas e Produz Respostas</h3>
    <ol>
      <li><strong>Tokenização:</strong> a sua frase é quebrada em fragmentos menores chamados <em>tokens</em> (palavras inteiras, sílabas ou caracteres).</li>
      <li><strong>Representação Vetorial:</strong> cada token é convertido em números em um espaço multidimensional (<em>embeddings</em>), onde termos com significados próximos ficam matematicamente vizinhos.</li>
      <li><strong>Mecanismo de Atenção (<em>Self-Attention</em>):</strong> o modelo analisa todas as palavras simultaneamente para identificar relações fortes no contexto (por exemplo, "banco de dados" vs. instituição financeira).</li>
      <li><strong>Geração Sequencial:</strong> o modelo prevê o próximo token mais coerente para iniciar a resposta e continua considerando os anteriores, construindo o texto frase a frase.</li>
    </ol>

    <h3>6. O que Significa Contexto?</h3>
    <p>
      O contexto é o ecossistema de informações que você fornece à IA. Imagine contratar um estagiário brilhante recém-formado: se você disser apenas <em>"Escreva uma proposta"</em>, ele não saberá para quem é, qual é o tom desejado, qual é o produto, nem qual é o orçamento. Na IA, <strong>contexto é tudo</strong>. A capacidade de lembrar o que foi dito na conversa depende da <em>janela de contexto</em>.
    </p>

    <h3>7. Por que uma Boa Pergunta Muda Completamente o Resultado?</h3>
    <ul>
      <li><strong>Pergunta ruim (genérica):</strong> <em>"Como melhorar minhas vendas?"</em> → gera conselhos óbvios e previsíveis.</li>
      <li><strong>Pergunta estruturada (rica em contexto):</strong> <em>"Atuo como consultor financeiro autônomo para microempresas do setor alimentício em São Paulo. Tenho 15 clientes ativos e quero atrair mais 5 no próximo trimestre através de abordagens diretas no LinkedIn. Meu ticket médio é R$ 1.500/mês. Elabore um roteiro de 3 mensagens de prospecção personalizadas, com tom consultivo e sem parecer invasivo, focando na dor da gestão de fluxo de caixa."</em> → gera rascunhos práticos prontos para revisão.</li>
    </ul>
    <p><strong>Instruções vagas geram respostas banais; instruções detalhadas geram resultados executivos.</strong></p>

    <h3>8. Utilizar IA para Conversar vs. para Executar Tarefas</h3>
    <p>
      Em vez de tratar a IA como um bate-papo informal, neste livro você aprende a postura do <strong>Operador Profissional de IA</strong>: delegar tarefas estruturadas como elaborar minutas de relatórios, revisar falhas lógicas em documentos, organizar planilhas, interpretar checklists de segurança e simular cenários de negociação.
    </p>

    <h3>9. Reflexão Editorial</h3>
    <div class="sample-box">
      <strong>A Inteligência Artificial jamais substituirá o pensamento crítico humano.</strong><br />
      A máquina possui velocidade e memória combinatória, mas carece de julgamento moral, sensibilidade ética e responsabilidade jurídica. A IA não assume a responsabilidade pela sua decisão financeira, pela segurança da sua família ou pela veracidade de um relatório técnico. <strong>Você é o arquiteto; a IA é a sua ferramenta.</strong>
    </div>

    <h2>Mapa Completo da Edição Definitiva (293 páginas)</h2>
    <p>Cada capítulo segue uma estrutura didática padronizada com objetivos, analogia cotidiana, demonstração antes/depois, passo a passo, erros frequentes, cuidados/limitações, exercício e checklist:</p>
    <ul>
      <li><strong>Módulo 1 — Conhecendo seu Assistente (8 capítulos):</strong> ChatGPT, Gemini, Claude, multimodalidade e critério de escolha.</li>
      <li><strong>Módulo 2 — Aprendendo a Dar Instruções (11 capítulos):</strong> engenharia de contexto, personas, restrições e Método <strong>C.O.P.I.L.O.T.O.</strong></li>
      <li><strong>Módulo 3 — IA para sua Vida Pessoal (10 capítulos):</strong> rotina, finanças pessoais, viagens, hábitos e limites éticos.</li>
      <li><strong>Módulo 4 — IA no Trabalho (11 capítulos):</strong> comunicação corporativa, e-mails, planilhas, dados e relatórios.</li>
      <li><strong>Módulo 5 — IA e Tecnologia para Não-Programadores (12 capítulos):</strong> automações leves, leitura de código, depuração e uso crítico.</li>
      <li><strong>Módulo 6 (Módulo Master) — Segurança da Informação e Cibersegurança com IA (11 capítulos):</strong> Tríade CIA, senhas/passkeys/MFA, phishing e engenharia social, LGPD/ANPD, proteção de redes, deepfakes/prompt injection e Plano Pessoal de Segurança em 7 etapas.</li>
      <li><strong>Módulo 7 — IA para Estudar e Aprender (10 capítulos):</strong> método socrático, Feynman, simulados e idiomas.</li>
      <li><strong>Módulo 8 — Criando seu Próprio Sistema de IA (10 capítulos):</strong> instruções personalizadas, bases de conhecimento e automações.</li>
      <li><strong>Módulo 9 — IA para Negócios e Empreendedorismo (12 capítulos):</strong> pesquisa de mercado, ofertas, comunicação e atendimento revisado.</li>
      <li><strong>Módulo 10 — Limites, Ética e Responsabilidade (10 capítulos):</strong> vieses, alucinações, direitos autorais e autonomia intelectual.</li>
      <li><strong>Projeto Final + Biblioteca de 50 Prompts + Checklist Bônus:</strong> montagem do sistema de 6 assistentes pessoais, 50 prompts estruturados por área e fichas práticas de auditoria.</li>
    </ul>

    <div class="sample-cta">
      <h3>Adquira o E-book Completo IA na Prática (293 páginas)</h3>
      <p>
        Inclui PDF completo (293 págs), EPUB (Kindle/leitores), Biblioteca com 50 Prompts Prontos e Bônus Checklist de Segurança e Assistentes.
      </p>
      <p style="margin:0">
        <strong>R$ 47,00</strong> (PIX ou Cartão pela Hotmart · garantia incondicional de 7 dias) ou <strong>7,50 π</strong> no Pi Browser:<br />
        Acesse <a href="https://hokage22b.com/ia-na-pratica">https://hokage22b.com/ia-na-pratica</a>
      </p>
    </div>
  </main>
</body>
</html>`;

  fs.mkdirSync(path.dirname(OUT_PDF_PATH), { recursive: true });
  const tempHtmlPath = path.join(os.tmpdir(), 'hk_ia_sample_' + Date.now() + '.html');
  fs.writeFileSync(tempHtmlPath, html, 'utf8');

  try {
    const exe = findBrowserExe();
    const outNormalized = OUT_PDF_PATH.replace(/\\/g, '/');
    const url = 'file:///' + tempHtmlPath.replace(/\\/g, '/');
    execSync(`"${exe}" --headless=new --disable-gpu --no-sandbox --print-to-pdf-no-header --print-to-pdf="${outNormalized}" "${url}"`, {
      stdio: 'inherit'
    });
  } finally {
    if (fs.existsSync(tempHtmlPath)) {
      fs.unlinkSync(tempHtmlPath);
    }
  }

  const stat = fs.statSync(OUT_PDF_PATH);
  const header = fs.readFileSync(OUT_PDF_PATH).subarray(0, 5).toString('utf8');
  if (header !== '%PDF-' || stat.size < 20000) {
    throw new Error(`PDF inválido ou pequeno demais (${stat.size} bytes, header=${header})`);
  }
  console.log(`[build-ia-sample-pdf] Amostra PDF gerada com sucesso: ${OUT_PDF_PATH} (${(stat.size / 1024).toFixed(1)} KB)`);
}

main();
