import type {DatabaseSync} from 'node:sqlite';
import type {Entry,Member} from './types';
export class ParticipantError extends Error { constructor(message:string,public status=400){super(message);} }
export const NO_PERSON_OVERLAP="NOT EXISTS (SELECT 1 FROM entries WHERE member_id=? AND (SELECT kind FROM members WHERE id=entries.member_id)='person' AND date=? AND start<? AND end>? AND id<>?)";
export function entryParticipant(db:DatabaseSync,actor:Member,body:Record<string,unknown>,existing?:Entry|null){
 const id=body.member_id===undefined?(existing?.member_id??actor.id):body.member_id;
 if(typeof id!=='string'||!id||id.length>100)throw new ParticipantError('Choisissez un prestataire valide.');
 const liveActor=db.prepare('SELECT role,active FROM members WHERE id=?').get(actor.id) as {role:string;active:number}|undefined;
 if(!liveActor?.active)throw new ParticipantError('Reconnectez-vous.',401);
 if(liveActor.role!=='admin'&&id!==actor.id)throw new ParticipantError('Seul un administrateur peut saisir au nom d’un autre prestataire.',403);
 if(existing&&existing.member_id!==id)throw new ParticipantError('Le prestataire d’une prestation existante ne peut pas être remplacé.',409);
 const owner=db.prepare('SELECT * FROM members WHERE id=?').get(id) as Member|undefined;
 if(!owner||(!owner.active&&existing?.member_id!==id))throw new ParticipantError('Choisissez un prestataire actif.');
 const count=body.people_count===undefined?(existing?.people_count??1):body.people_count;
 if(typeof count!=='number'||!Number.isSafeInteger(count)||count<1||count>1000)throw new ParticipantError('Indiquez un nombre entier de personnes, entre 1 et 1 000.');
 if(owner.kind!=='company'&&count!==1)throw new ParticipantError('Un prestataire individuel représente une seule personne. Choisissez une entreprise pour un effectif multiple.');
 return {id:owner.id,kind:owner.kind??'person',people_count:count};
}
