// Converte o conteúdo do editor (JSON) em Markdown
function marcas(texto, marks = []) {
  let t = texto
  for (const m of marks) {
    if (m.type === 'code') t = '`' + t + '`'
    else if (m.type === 'bold') t = `**${t}**`
    else if (m.type === 'italic') t = `*${t}*`
    else if (m.type === 'strike') t = `~~${t}~~`
    else if (m.type === 'highlight') t = `==${t}==`
    else if (m.type === 'link') t = `[${t}](${m.attrs.href})`
  }
  return t
}

const inline = (no) =>
  (no.content || [])
    .map((n) => (n.type === 'text' ? marcas(n.text, n.marks) : n.type === 'hardBreak' ? '  \n' : ''))
    .join('')

function recuar(texto, prefixo) {
  return texto
    .split('\n')
    .map((l, i) => (i === 0 ? l : l ? prefixo + l : l))
    .join('\n')
}

function bloco(no) {
  const filhos = (no.content || []).map(bloco)
  switch (no.type) {
    case 'paragraph':
      return inline(no)
    case 'heading':
      return '#'.repeat(no.attrs.level) + ' ' + inline(no)
    case 'blockquote':
      return filhos
        .join('\n\n')
        .split('\n')
        .map((l) => '> ' + l)
        .join('\n')
    case 'horizontalRule':
      return '---'
    case 'codeBlock': {
      const codigo = (no.content || []).map((n) => n.text).join('')
      return (
        '```' +
        (no.attrs?.language && no.attrs.language !== 'plaintext' ? no.attrs.language : '') +
        '\n' +
        codigo +
        '\n```'
      )
    }
    case 'bulletList':
      return (no.content || []).map((li) => '- ' + recuar(bloco(li), '  ')).join('\n')
    case 'orderedList':
      return (no.content || []).map((li, i) => `${(no.attrs?.start || 1) + i}. ` + recuar(bloco(li), '   ')).join('\n')
    case 'taskList':
      return (no.content || [])
        .map((li) => `- [${li.attrs?.checked ? 'x' : ' '}] ` + recuar(bloco(li), '  '))
        .join('\n')
    case 'listItem':
    case 'taskItem':
      return filhos.join('\n')
    case 'table': {
      const linhas = (no.content || []).map((tr) =>
        (tr.content || []).map((c) => (c.content || []).map(bloco).join(' ').replace(/\|/g, '\\|').replace(/\n/g, ' ')),
      )
      if (!linhas.length) return ''
      const larg = Math.max(...linhas.map((l) => l.length))
      const norm = linhas.map((l) => [...l, ...Array(larg - l.length).fill('')])
      const fmt = (l) => '| ' + l.join(' | ') + ' |'
      return [fmt(norm[0]), fmt(Array(larg).fill('---')), ...norm.slice(1).map(fmt)].join('\n')
    }
    default:
      return filhos.join('\n\n')
  }
}

export function jsonParaMarkdown(doc, titulo) {
  const corpo = (doc?.content || []).map(bloco).join('\n\n')
  return (titulo ? `# ${titulo}\n\n` : '') + corpo + '\n'
}

// Nome de arquivo seguro: "Ponteiros em C" -> "Ponteiros em C"
export function nomeArquivo(titulo) {
  return (
    (titulo || 'Sem título')
      .replace(/[\\/:*?"<>|]/g, '')
      .trim()
      .slice(0, 80) || 'nota'
  )
}

export function baixarTexto(nome, texto, tipo = 'text/markdown') {
  const url = URL.createObjectURL(new Blob([texto], { type: tipo + ';charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

const escapar = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// PDF: abre a janela de impressão do navegador (escolha "Salvar como PDF")
export function imprimirNota(titulo, html) {
  const iframe = document.createElement('iframe')
  iframe.style.cssText = 'position:fixed;width:0;height:0;border:0;opacity:0'
  document.body.appendChild(iframe)
  const doc = iframe.contentDocument
  doc.open()
  doc.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${escapar(titulo)}</title><style>
    body{font:15px/1.65 -apple-system,"Segoe UI",Roboto,sans-serif;color:#1d1d1f;max-width:720px;margin:0 auto;padding:24px}
    h1.titulo{font-size:28px;margin:0 0 16px}h1{font-size:24px}h2{font-size:20px}h3{font-size:17px}
    pre{background:#f6f8fa;border:1px solid #e5e5ea;border-radius:8px;padding:12px;font:13px/1.5 Consolas,monospace;white-space:pre-wrap;word-break:break-word}
    code{font-family:Consolas,monospace;background:#f0f0f2;border-radius:4px;padding:1px 4px}pre code{background:none;padding:0}
    blockquote{border-left:3px solid #a78bfa;margin-left:0;padding-left:14px;color:#6e6e73}
    table{border-collapse:collapse;width:100%}td,th{border:1px solid #d0d0d5;padding:6px 10px;text-align:left}th{background:#f5f5f7}
    ul[data-type=taskList]{list-style:none;padding-left:4px}ul[data-type=taskList] li{display:flex;gap:8px}
    mark{background:#fde68a}.hljs-comment{color:#008000}.hljs-keyword{color:#0000ff}.hljs-string{color:#a31515}.hljs-number{color:#098658}.hljs-built_in,.hljs-type{color:#267f99}.hljs-title{color:#795e26}.hljs-meta{color:#af00db}
    @media print{body{padding:0}}
  </style></head><body><h1 class="titulo">${escapar(titulo)}</h1>${html}</body></html>`)
  doc.close()
  setTimeout(() => {
    iframe.contentWindow.focus()
    iframe.contentWindow.print()
    setTimeout(() => iframe.remove(), 1500)
  }, 250)
}
