import { Icon } from './Icon'
import type { AdminAnswerOption } from '../api/adminTypes'
import { fieldError, optionError } from '../lib/adminForm'

export interface QuestionEditorValue {
  text: string
  explanation: string
  order: number
  options: AdminAnswerOption[]
}

interface QuestionEditorProps {
  value: QuestionEditorValue
  onChange: (value: QuestionEditorValue) => void
  error?: unknown
  idPrefix: string
}

export function QuestionEditor({ value, onChange, error, idPrefix }: QuestionEditorProps) {
  function updateOption(index: number, patch: Partial<AdminAnswerOption>) {
    const options = value.options.map((option, i) => (i === index ? { ...option, ...patch } : option))
    onChange({ ...value, options })
  }

  function setCorrect(index: number) {
    onChange({
      ...value,
      options: value.options.map((option, i) => ({ ...option, is_correct: i === index })),
    })
  }

  function addOption() {
    onChange({
      ...value,
      options: [...value.options, { text: '', is_correct: false, order: value.options.length + 1 }],
    })
  }

  function removeOption(index: number) {
    const options = value.options.filter((_, i) => i !== index).map((option, i) => ({ ...option, order: i + 1 }))
    onChange({ ...value, options })
  }

  const correctCount = value.options.filter((option) => option.is_correct).length

  return (
    <div className="question-editor">
      <div className="field">
        <label className="field-label" htmlFor={`${idPrefix}-text`}>Savol matni</label>
        <textarea id={`${idPrefix}-text`} className="input" rows={3} value={value.text} onChange={(event) => onChange({ ...value, text: event.target.value })} aria-invalid={fieldError(error, 'text') ? true : undefined} />
        {fieldError(error, 'text') ? <p className="field-error">{fieldError(error, 'text')}</p> : null}
      </div>

      <div className="form-grid">
        <div className="field">
          <label className="field-label" htmlFor={`${idPrefix}-explanation`}>Izoh</label>
          <textarea id={`${idPrefix}-explanation`} className="input" rows={2} value={value.explanation} onChange={(event) => onChange({ ...value, explanation: event.target.value })} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor={`${idPrefix}-order`}>Tartib</label>
          <input id={`${idPrefix}-order`} className="input" type="number" min={0} value={value.order} onChange={(event) => onChange({ ...value, order: Number(event.target.value) })} />
        </div>
      </div>

      <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="field-label">Javob variantlari (bittasi to‘g‘ri)</legend>
        <div className="option-editor-list">
          {value.options.map((option, index) => (
            <div className="option-editor" key={index}>
              <label className="checkbox" title="To‘g‘ri deb belgilash">
                <input type="radio" name={`${idPrefix}-correct`} checked={option.is_correct} onChange={() => setCorrect(index)} />
                To‘g‘ri
              </label>
              <div className="field" style={{ flex: 1, minWidth: 160 }}>
                <input
                  className="input"
                  value={option.text}
                  onChange={(event) => updateOption(index, { text: event.target.value })}
                  placeholder={`${index + 1}-variant`}
                  aria-label={`${index + 1}-variant matni`}
                  aria-invalid={optionError(error, index, 'text') ? true : undefined}
                />
                {optionError(error, index, 'text') ? <p className="field-error">{optionError(error, index, 'text')}</p> : null}
              </div>
              <div className="field" style={{ maxWidth: 90 }}>
                <input className="input" type="number" min={0} value={option.order} onChange={(event) => updateOption(index, { order: Number(event.target.value) })} aria-label={`${index + 1}-variant tartibi`} />
              </div>
              <button type="button" className="icon-btn" onClick={() => removeOption(index)} disabled={value.options.length <= 1} aria-label="Variantni o‘chirish">
                <Icon name="x" size={16} />
              </button>
            </div>
          ))}
        </div>
        {fieldError(error, 'options') ? <p className="field-error">{fieldError(error, 'options')}</p> : null}
        {correctCount !== 1 ? <p className="field-error">Aynan bitta variant to‘g‘ri bo‘lishi kerak.</p> : null}
        <button type="button" className="btn btn-ghost btn-sm" onClick={addOption} style={{ marginTop: '0.5rem' }}>
          <Icon name="check" size={15} /> Yana variant qo‘shish
        </button>
      </fieldset>
    </div>
  )
}
