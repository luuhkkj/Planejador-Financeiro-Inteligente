import { useRef } from 'react'
import type { Theme } from '../types'
import { Icon } from '../components/Common'

export function SettingsPage({
  onExport,
  onImport,
  theme,
  onThemeChange,
}: {
  onExport: () => void
  onImport: (file: File) => void
  theme: Theme
  onThemeChange: (theme: Theme) => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  return (
    <div className='page-content settings-content'>
      <section className='panel settings-section'>
        <div className='settings-section-heading'>
          <div>
            <h2>Preferências da aplicação</h2>
            <p>Escolha como prefere utilizar o Compasso.</p>
          </div>
        </div>
        <div className='setting-row'>
          <div className='setting-label'>
            <span className='setting-icon'>
              <Icon src='/icons/moon.svg' />
            </span>
            <div>
              <strong>Tema</strong>
              <span>Aparência da aplicação</span>
            </div>
          </div>
          <select
            className='settings-select'
            value={theme}
            onChange={(event) =>
              onThemeChange(event.target.value === 'dark' ? 'dark' : 'light')
            }
            aria-label='Tema da aplicação'
          >
            <option value='light'>Claro</option>
            <option value='dark'>Escuro</option>
          </select>
        </div>
        <div className='setting-row'>
          <div className='setting-label'>
            <span className='setting-icon'>
              <Icon src='/icons/bell.svg' />
            </span>
            <div>
              <strong>Notificações</strong>
              <span>Lembretes automáticos ainda não estão disponíveis</span>
            </div>
          </div>
          <span>Em breve</span>
        </div>
      </section>
      <section className='panel settings-section'>
        <div className='settings-section-heading'>
          <div>
            <h2>Dados e backup</h2>
            <p>Salve uma cópia ou recupere seus dados financeiros.</p>
          </div>
        </div>
        <div className='backup-actions'>
          <button className='button button-primary' onClick={onExport}>
            <Icon src='/icons/download.svg' /> Exportar dados
          </button>
          <button
            className='button button-outline'
            onClick={() => fileRef.current?.click()}
          >
            <Icon src='/icons/upload.svg' /> Importar backup
          </button>
          <input
            ref={fileRef}
            type='file'
            accept='application/json,.json'
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) onImport(file)
              event.currentTarget.value = ''
            }}
          />
        </div>
        <div className='privacy-note'>
          <Icon src='/icons/lock.svg' />
          <p>
            <strong>Seus dados ficam armazenados neste navegador.</strong>
            <br />
            Ao usar o assistente, um resumo das movimentações, recorrências,
            parcelas, metas e previsões é enviado ao Google Gemini para gerar
            respostas.
          </p>
        </div>
      </section>
      <section className='settings-footer'>
        <span>COMPASSO • VERSÃO 1.0.0</span>
        <span>Organize o seu ritmo e planeje seu futuro.</span>
      </section>
    </div>
  )
}
