'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { locations } from '@/data/locations';
import styles from './enquiry-form.module.css';
import './interior.css';

type EnquiryFormProps = { defaultType?: string; variant?: 'default' | 'franchise' | 'contact' };

export function EnquiryForm({ defaultType = 'General enquiry', variant = 'default' }: EnquiryFormProps) {
  const isFranchise = variant === 'franchise';
  const isContact = variant === 'contact';
  const isStyled = isFranchise || isContact;
  const [type, setType] = useState(isFranchise ? 'Franchising' : defaultType);
  const [draftUrl, setDraftUrl] = useState('');

  useEffect(() => {
    if (!isFranchise && defaultType === 'General enquiry' && new URLSearchParams(window.location.search).get('type') === 'Careers') {
      setType('Careers');
    }
  }, [defaultType, isFranchise]);

  function prepareDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const email = String(data.get('email') || '').trim();
    const message = String(data.get('message') || '').trim();
    const nameInput = form.elements.namedItem('name') as HTMLInputElement;
    const messageInput = form.elements.namedItem('message') as HTMLTextAreaElement;
    nameInput.setCustomValidity(name ? '' : 'Please enter your name. Spaces alone are not a name.');
    messageInput.setCustomValidity(message.length >= 10 ? '' : 'Please enter a message with at least 10 characters, excluding spaces at the beginning and end.');
    if (!form.reportValidity()) return;
    const body = [
      `Hello BRIM,`, '', message, '',
      `Name: ${name}`, `Email: ${email}`,
      data.get('phone') ? `Phone: ${String(data.get('phone')).trim()}` : '',
      data.get('location') ? `${type === 'Franchising' ? 'Proposed location' : 'Restaurant'}: ${data.get('location')}` : '',
      data.get('experience') ? `Experience: ${String(data.get('experience')).trim()}` : '',
    ].filter((line, index, lines) => line !== '' || (index > 0 && lines[index - 1] !== '')).join('\n');
    const url = `mailto:info@brimburgers.com?subject=${encodeURIComponent(`BRIM — ${type}`)}&body=${encodeURIComponent(body)}`;
    setDraftUrl(url);
    window.location.href = url;
  }

  const nameAndEmail = <div className="form-row">
    <div className="form-field"><label htmlFor="enquiry-name">Your name <span>(required)</span></label><input id="enquiry-name" name="name" onInput={(event) => event.currentTarget.setCustomValidity('')} autoComplete="name" required maxLength={120} placeholder="First and last name" /></div>
    <div className="form-field"><label htmlFor="enquiry-email">Email address <span>(required)</span></label><input id="enquiry-email" name="email" type="email" autoComplete="email" required maxLength={200} placeholder="you@example.com" /></div>
  </div>;
  const phoneField = <div className="form-field"><label htmlFor="enquiry-phone">Phone number <span>(optional)</span></label><input id="enquiry-phone" name="phone" type="tel" autoComplete="tel" maxLength={40} placeholder="Your contact number" /></div>;
  const locationField = <div className="form-field"><label htmlFor="enquiry-location">{type === 'Franchising' ? 'Proposed location' : 'Restaurant'} <span>(optional)</span></label>{type === 'Franchising' ? <input id="enquiry-location" name="location" maxLength={150} placeholder="Town or city" /> : <div className="select-wrap"><select id="enquiry-location" name="location" defaultValue=""><option value="">Choose a restaurant</option>{locations.filter((location) => location.status === 'open').map((location) => <option key={location.id} value={location.name}>{location.name.replace(/^Brim /, '')}</option>)}</select><span aria-hidden="true">⌄</span></div>}</div>;
  const experienceField = type === 'Franchising' && <div className="form-field"><label htmlFor="enquiry-experience">A little about your experience <span>(optional)</span></label><input id="enquiry-experience" name="experience" maxLength={300} placeholder={isFranchise ? 'Business or hospitality' : 'Your business or hospitality background'} /></div>;
  const messageField = <div className="form-field"><label htmlFor="enquiry-message">Your message <span>(required)</span></label><textarea id="enquiry-message" name="message" onInput={(event) => event.currentTarget.setCustomValidity('')} rows={isStyled ? 4 : 5} required maxLength={2000} minLength={10} placeholder={type === 'Franchising' ? 'Tell us about your plans and what you’d like to know…' : 'What’s on your mind?'} /></div>;

  return <div id="contact-form" className={isStyled ? `${styles.panel}${isContact ? ` ${styles.contactPanel}` : ''}` : 'enquiry-form-wrap'}>
    {isStyled ? <div className={styles.heading}>
      <h2>{isFranchise ? 'Franchise enquiry' : 'Send us a note'}</h2>
      <p>Start with the details below. We’ll prepare an email draft for you to review and send.</p>
    </div> : <><h2>A LITTLE HELLO<br />GOES A LONG WAY.</h2><p className="enquiry-form-intro">Fill in the details below to create an email draft. You can review and send it from your email app.</p></>}
    <form className={`enquiry-form${isStyled ? ` ${styles.form}` : ''}`} aria-label={isFranchise ? 'Franchise enquiry' : isContact ? 'Contact enquiry' : undefined} onSubmit={prepareDraft} onChange={() => { if (draftUrl) setDraftUrl(''); }}>
      {isFranchise ? <>
        <input type="hidden" name="type" value="Franchising" />
        <fieldset className={styles.fieldset}><legend>Your details</legend>{nameAndEmail}<div className="form-row">{phoneField}{locationField}</div></fieldset>
        <fieldset className={styles.fieldset}><legend>Your plans</legend>{experienceField}{messageField}</fieldset>
      </> : <>
        <div className="form-field"><label htmlFor="enquiry-type">What’s it about?</label><div className="select-wrap"><select id="enquiry-type" name="type" value={type} onChange={(event) => setType(event.target.value)}><option>General enquiry</option><option>Feedback</option><option>Franchising</option><option>Careers</option><option>Press & partnerships</option></select><span aria-hidden="true">⌄</span></div></div>
        {nameAndEmail}<div className="form-row">{phoneField}{locationField}</div>{experienceField}{messageField}
      </>}
      <div className="form-submit-row"><button type="submit" className="button">Create email draft</button><p>Your message is only sent when you send it from your email app.</p></div>
      {draftUrl && <div className="enquiry-draft-notice" role="status"><strong>Your draft is ready.</strong><p>Review your message and send it from your email app. If it hasn’t opened, <a href={draftUrl}>open the draft here</a>, or email <a href="mailto:info@brimburgers.com">info@brimburgers.com</a> directly.</p></div>}
    </form>
  </div>;
}
