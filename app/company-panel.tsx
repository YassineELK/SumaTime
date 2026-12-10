'use client';

import {useRef, useState} from 'react';
import type {State} from '@/lib/types';
import {MemberFee} from './billing-settings';
import ProviderRateSettings from './provider-rate-settings';

export default function CompanyPanel({data, reload}: {data: State; reload: () => void}) {
  const [name, setName] = useState(''), [id, setId] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const nameInput = useRef<HTMLInputElement>(null);
  const companies = data.members.filter(member => member.kind === 'company');

  async function save(body: object, message: string) {
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch('/api/time', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)});
      const result = await response.json() as {error?: string};
      if (!response.ok) throw Error(result.error || 'Enregistrement impossible.');
      setNotice(message); reload(); return true;
    } catch (error) {
      setError((error as Error).message); return false;
    } finally {setBusy(false);}
  }

  return <section className="company-directory" aria-label="Entreprises prestataires">
    <header className="company-directory-heading">
      <h2>Entreprises prestataires</h2>
      <p>Une entreprise, plusieurs intervenants. Saisissez ses activités depuis le calendrier ou Ajouter une prestation.</p>
    </header>
    {error && <div className="alert error" role="alert">{error}</div>}
    {notice && <div className="alert success" role="status">{notice}</div>}
    <div className="company-directory-grid">
      <section className="panel company-create">
        <h3>{id ? 'Modifier l’entreprise' : 'Ajouter une entreprise'}</h3>
        <form className="company-form" onSubmit={async event => {
          event.preventDefault();
          if (await save({action: 'company', id: id || undefined, name}, id ? 'Entreprise mise à jour.' : 'Entreprise ajoutée.')) {
            setName(''); setId('');
          }
        }}>
          <label>Nom de l’entreprise prestataire
            <input ref={nameInput} required maxLength={100} value={name} onChange={event => setName(event.target.value)} disabled={busy} />
          </label>
          <p className="company-form-help">L’entreprise ne reçoit aucun compte de connexion. Le nombre de personnes se renseigne sur chaque activité.</p>
          <div className="company-form-actions">
            <button className="primary full" disabled={busy}>{busy ? 'Enregistrement…' : id ? 'Enregistrer l’entreprise' : 'Ajouter l’entreprise'}</button>
            {id && <button type="button" className="secondary" disabled={busy} onClick={() => {setId(''); setName(''); setError('');}}>Annuler</button>}
          </div>
        </form>
      </section>
      <section className="panel company-list" aria-label="Répertoire des entreprises">
        <header className="company-list-heading"><h3>Répertoire des entreprises</h3><span className="count">{companies.length}</span></header>
        {!companies.length && <p className="company-empty">Aucune entreprise prestataire pour le moment.</p>}
        {companies.map(member => <article className="company-card" key={member.id}>
          <div className="company-name-row">
            <span className="client-monogram" aria-hidden="true">{member.name.slice(0, 2).toUpperCase()}</span>
            <div className="company-identity"><strong>{member.name}</strong><small>{member.active ? 'Entreprise disponible pour la saisie' : 'Archivée · historique conservé'}</small></div>
          </div>
          <div className="company-card-actions">
            <button className="secondary" disabled={busy} onClick={() => {setId(member.id); setName(member.name); setNotice(''); setError(''); nameInput.current?.focus();}}>Modifier le nom</button>
            <button className="secondary" disabled={busy} onClick={() => void save({action: 'memberActive', id: member.id, active: !member.active}, member.active ? 'Entreprise archivée. Historique conservé.' : 'Entreprise réactivée.')}>{member.active ? 'Archiver' : 'Réactiver'}</button>
          </div>
          <MemberFee member={member} onSaved={reload} />
          <ProviderRateSettings compact memberId={member.id} onSaved={reload} />
        </article>)}
      </section>
    </div>
  </section>;
}
