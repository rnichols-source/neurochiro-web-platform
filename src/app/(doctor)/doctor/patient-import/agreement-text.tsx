import { isListBlock, isTableBlock, type AgreementBlock } from '@/lib/patient-import/agreement-text'

function Rich({ text }: { text: string }) {
  const parts = text.split('**')
  return <>{parts.map((part, i) => (i % 2 === 1 ? <strong key={i}>{part}</strong> : <span key={i}>{part}</span>))}</>
}

export function AgreementText({ blocks }: { blocks: AgreementBlock[] }) {
  return (
    <div className="grid gap-2 text-[14px] leading-relaxed text-[#15202B]">
      {blocks.map((block, i) => {
        if (block.kind === 'h1') return <h3 key={i} className="mt-3 text-[16px] font-extrabold text-[#0E857A]">{block.value}</h3>
        if (block.kind === 'h2') return <h4 key={i} className="mt-2 text-[15px] font-bold">{block.value}</h4>
        if (block.kind === 'p') return <p key={i}><Rich text={block.value} /></p>
        if (isTableBlock(block)) {
          return (
            <div key={i} className="overflow-x-auto">
              <table className="w-full border-collapse text-[13px]">
                <tbody>
                  {block.value.map((row, r) => (
                    <tr key={r} className={r === 0 ? 'bg-[#DCF1EE] font-bold' : ''}>
                      {row.map((cell, c) => <td key={c} className="border border-[#E5E9EE] p-1.5 align-top">{cell}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
        if (!isListBlock(block)) return null
        return (
          <ul key={i} className={`grid gap-1 pl-5 ${block.kind === 'box' ? 'rounded-xl bg-[#F5F3EF] p-3' : ''}`} style={{ listStyle: block.kind === 'ul' ? 'disc' : 'none' }}>
            {block.value.map((item, j) => <li key={j}><Rich text={item.replace(/^•\s*/, '')} /></li>)}
          </ul>
        )
      })}
    </div>
  )
}
