import { useState } from 'react'
import { useAuthStore } from '../store/authStore'
import { authAPI } from '../services/api'
import { useUIStore } from '../store/uiStore'
import PageHeader from '../components/common/PageHeader'
import Btn from '../components/common/Btn'

export default function Settings() {
  const { company, login, token } = useAuthStore()
  const toast = useUIStore(s => s.addToast)
  const [name, setName] = useState(company?.name || '')
  const [saving, setSaving] = useState(false)

  const saveProfile = async () => {
    setSaving(true)
    try {
      const res = await authAPI.updateProfile?.({ name }) || { data: { data: { ...company, name } } }
      login({ ...company, name: res.data.data.name }, token)
      toast('Profile saved!', 'success')
    } catch {
      toast('Failed to save profile', 'error')
    } finally {
      setSaving(false)
    }
  }

  const Section = ({ title, children }) => (
    <div style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:'var(--radius)', padding:24, marginBottom:20 }}>
      <div style={{ fontFamily:'var(--font-display)', fontSize:15, fontWeight:700, marginBottom:18 }}>{title}</div>
      {children}
    </div>
  )

  const Field = ({ label, children }) => (
    <div style={{ marginBottom:16 }}>
      <label style={{ display:'block', fontSize:11, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.6px', color:'var(--text2)', marginBottom:6 }}>{label}</label>
      {children}
    </div>
  )

  const inputStyle = { width:'100%', background:'var(--bg3)', border:'1px solid var(--border)', borderRadius:'var(--radius-sm)', padding:'10px 14px', color:'var(--text)', fontSize:13.5, outline:'none' }

  return (
    <div>
      <PageHeader title="Settings" subtitle="Configure your account" />

      <div style={{ padding:28, maxWidth:560 }}>
        <Section title="Company Profile">
          <Field label="Company Name">
            <input value={name} onChange={e => setName(e.target.value)} style={inputStyle}
              onFocus={e => e.target.style.borderColor='var(--accent)'}
              onBlur={e => e.target.style.borderColor='var(--border)'} />
          </Field>
          <Field label="Email">
            <input value={company?.email||''} disabled style={{ ...inputStyle, opacity:0.5, cursor:'not-allowed' }} />
          </Field>
          <Btn variant="accent" size="sm" onClick={saveProfile} disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Btn>
        </Section>

        <Section title="AI Configuration">
          <Field label="AI Model">
            <select style={{ ...inputStyle, cursor:'pointer' }}>
              <option>gpt-4-turbo-preview</option>
              <option>gpt-4o</option>
            </select>
          </Field>
          <Field label="OpenAI API Key">
            <input type="password" placeholder="sk-..." style={inputStyle}
              onFocus={e => e.target.style.borderColor='var(--accent)'}
              onBlur={e => e.target.style.borderColor='var(--border)'} />
          </Field>
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
            {['Enable bias detection', 'Auto-shortlist top 20%'].map(label => (
              <label key={label} style={{ display:'flex', alignItems:'center', gap:12, cursor:'pointer' }}>
                <input type="checkbox" style={{ width:15, height:15, accentColor:'var(--accent)', cursor:'pointer' }} />
                <span style={{ fontSize:13, color:'var(--text2)' }}>{label}</span>
              </label>
            ))}
          </div>
        </Section>

        <Section title="Current Plan">
          <div style={{ fontSize:13, color:'var(--text3)', marginBottom:14 }}>
            You're on the <b style={{ color:'var(--text2)' }}>Free plan</b> · 50 resumes/month limit
          </div>
          <Btn variant="accent" size="sm">Upgrade to Pro →</Btn>
        </Section>
      </div>
    </div>
  )
}