'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { locations } from '@/data/locations';
import { enquiryEmail, enquiryTypes, isMailbox, type Enquiry } from '@/lib/enquiry';
import styles from './enquiry-form.module.css';
import './interior.css';

type EnquiryFormProps = { defaultType?: string; variant?: 'default' | 'franchise' | 'contact'; guided?: boolean };
type Submission = { kind: 'idle' | 'sending' | 'sent' } | { kind: 'local' | 'draft' | 'error'; url: string; reason?: string };
const staticExport = process.env.NEXT_PUBLIC_BRIM_STATIC === '1';
const localPreview = !staticExport && process.env.NODE_ENV === 'development';
const endpoint = '/api/enquiries/';

export function EnquiryForm({ defaultType = 'General enquiry', variant = 'default', guided = false }: EnquiryFormProps) {
  const isFranchise = variant === 'franchise';
  const isContact = variant === 'contact';
  const isStyled = isFranchise || isContact;
  const stepByStep = guided && isFranchise;
  const [step, setStep] = useState(0);
  const [review, setReview] = useState<Enquiry | null>(null);
  const progress = useRef<HTMLParagraphElement>(null);
  const moved = useRef(false);
  const [type, setType] = useState(isFranchise ? 'Franchising' : defaultType);
  const [submission, setSubmission] = useState<Submission>({ kind: 'idle' });
  const busy = submission.kind === 'sending';
  const completed = submission.kind === 'sent' || submission.kind === 'local';
  const finalStep = !stepByStep || step === 2;

  function changeStep(next: number) {
    if (busy) return;
    moved.current = true;
    if (next !== 2) setReview(null);
    setSubmission({ kind: 'idle' });
    setStep(next);
  }

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    progress.current?.focus();
  }, [step]);

  useEffect(() => {
    if (!isFranchise && defaultType === 'General enquiry' && new URLSearchParams(window.location.search).get('type') === 'Careers') {
      setType('Careers');
    }
  }, [defaultType, isFranchise]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || completed) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const field = (key: string) => String(data.get(key) || '').trim();
    const name = field('name');
    const email = field('email');
    const message = field('message');
    const nameInput = form.elements.namedItem('name') as HTMLInputElement;
    const emailInput = form.elements.namedItem('email') as HTMLInputElement;
    const messageInput = form.elements.namedItem('message') as HTMLTextAreaElement;
    nameInput.setCustomValidity(name ? '' : 'Please enter your name. Spaces alone are not a name.');
    emailInput.setCustomValidity(isMailbox(email) ? '' : 'Enter a valid email address, such as you@example.com.');
    messageInput.setCustomValidity(message.length >= 10 ? '' : 'Please enter a message with at least 10 characters, excluding spaces at the beginning and end.');
    if (stepByStep) {
      // Hidden steps stay mounted to retain entries on Back. Validate only the
      // current and completed steps, never a field the visitor cannot reach.
      const invalid = [nameInput, emailInput, ...(step === 0 ? [] : [messageInput])].find(input => !input.validity.valid);
      if (invalid) {
        const target = invalid === messageInput ? 1 : 0;
        if (target === step) invalid.reportValidity();
        else {
          changeStep(target);
          window.setTimeout(() => invalid.reportValidity(), 0);
        }
        return;
      }
      if (step === 0) {
        changeStep(1);
        return;
      }
    } else if (!form.reportValidity()) return;
    const enquiry = {
      name, email, type, message, phone: field('phone'), location: field('location'),
      experience: field('experience'), website: field('website'),
    };
    if (!finalStep) {
      setReview(enquiry);
      changeStep(2);
      return;
    }
    const { subject, text } = enquiryEmail(enquiry);
    const url = `mailto:info@brimburgers.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    if (staticExport) {
      setSubmission({ kind: 'draft', url });
      window.location.href = url;
      return;
    }
    setSubmission({ kind: 'sending' });
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 35_000);
    try {
      const response = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(enquiry),
        signal: controller.signal, redirect: 'error',
      });
      if (!response.ok) {
        const reason = response.status === 429 ? 'Please wait ten minutes before trying again.'
          : response.status === 400 ? 'Please check your details and try again.'
          : 'Online enquiries are unavailable right now.';
        setSubmission({ kind: 'error', url, reason });
        return;
      }
      const result = await response.json();
      if (result.status === 'local') setSubmission({ kind: 'local', url });
      else if (result.status === 'sent') {
        form.reset();
        setSubmission({ kind: 'sent' });
      } else throw new Error('Unexpected response');
    } catch {
      setSubmission({ kind: 'error', url, reason: 'We couldn’t confirm your submission. Your details are still here.' });
    } finally {
      window.clearTimeout(timeout);
    }
  }

  const nameAndEmail = <div className="form-row">
    <div className="form-field"><label htmlFor="enquiry-name">Your name <span>(required)</span></label><input id="enquiry-name" name="name" onInput={(event) => event.currentTarget.setCustomValidity('')} autoComplete="name" required maxLength={120} placeholder="First and last name" /></div>
    <div className="form-field"><label htmlFor="enquiry-email">Email address <span>(required)</span></label><input id="enquiry-email" name="email" type="email" onInput={(event) => event.currentTarget.setCustomValidity('')} autoComplete="email" required maxLength={200} placeholder="you@example.com" /></div>
  </div>;
  const phoneField = <div className="form-field"><label htmlFor="enquiry-phone">Phone number <span>(optional)</span></label><input id="enquiry-phone" name="phone" type="tel" autoComplete="tel" maxLength={40} placeholder="Your contact number" /></div>;
  const locationField = <div className="form-field"><label htmlFor="enquiry-location">{type === 'Franchising' ? 'Proposed location' : 'Restaurant'} <span>(optional)</span></label>{type === 'Franchising' ? <input id="enquiry-location" name="location" maxLength={150} placeholder="Town or city" /> : <div className="select-wrap"><select id="enquiry-location" name="location" defaultValue=""><option value="">Choose a restaurant</option>{locations.filter((location) => location.status === 'open').map((location) => <option key={location.id} value={location.name}>{location.name.replace(/^Brim /, '')}</option>)}</select><span aria-hidden="true">⌄</span></div>}</div>;
  const experienceField = type === 'Franchising' && <div className="form-field"><label htmlFor="enquiry-experience">A little about your experience <span>(optional)</span></label><input id="enquiry-experience" name="experience" maxLength={300} placeholder={isFranchise ? 'Business or hospitality' : 'Your business or hospitality background'} /></div>;
  const messageField = <div className="form-field"><label htmlFor="enquiry-message">Your message <span>(required)</span></label><textarea id="enquiry-message" name="message" onInput={(event) => event.currentTarget.setCustomValidity('')} rows={isStyled ? 4 : 5} required maxLength={2000} minLength={10} placeholder={type === 'Franchising' ? 'Tell us about your plans and what you’d like to know…' : 'What’s on your mind?'} /></div>;

  const intro = staticExport ? 'Fill in your details to prepare an email for you to review and send.'
    : localPreview ? 'Local preview only. This saves an enquiry on this computer without emailing BRIM. Use test details.'
    : 'Tell us how we can help and where to send our reply.';
  return <div id="contact-form" className={isStyled ? `${styles.panel}${isContact ? ` ${styles.contactPanel}` : ''}` : 'enquiry-form-wrap'}>
    {isStyled ? <div className={styles.heading}>
      <h2>{isFranchise ? 'Franchise enquiry' : 'Send us a note'}</h2>
      <p>{intro}</p>
    </div> : <><h2>A LITTLE HELLO<br />GOES A LONG WAY.</h2><p className="enquiry-form-intro">{intro}</p></>}
    <noscript>To make an enquiry without JavaScript, email <a href="mailto:info@brimburgers.com">info@brimburgers.com</a>.</noscript>
    <form method="post" noValidate={stepByStep} action={staticExport ? undefined : endpoint} className={`enquiry-form${isStyled ? ` ${styles.form}` : ''}`} aria-label={isFranchise ? 'Franchise enquiry' : isContact ? 'Contact enquiry' : undefined} aria-busy={busy} onSubmit={submit} onChange={() => { if (!busy && submission.kind !== 'idle') setSubmission({ kind: 'idle' }); }}>
      <label className={styles.trap} aria-hidden="true">Leave this field blank<input type="text" name="website" autoComplete="off" tabIndex={-1} /></label>
      {stepByStep && !completed && <div className={styles.progress}>
        <p ref={progress} tabIndex={-1}>Step {step + 1} of 3<span className="visually-hidden">. {['Your details', 'Your plans', 'Review and send'][step]}</span></p>
        <div aria-hidden="true"><span style={{ width: `${(step + 1) * 100 / 3}%` }} /></div>
      </div>}
      <fieldset className={styles.fields} disabled={busy} role="presentation" hidden={stepByStep && completed}>
      {isFranchise ? <>
        <input type="hidden" name="type" value="Franchising" />
        <fieldset className={styles.fieldset} hidden={stepByStep && step !== 0}>
          <legend>Your details</legend>{nameAndEmail}
          {stepByStep ? phoneField : <div className="form-row">{phoneField}{locationField}</div>}
        </fieldset>
        <fieldset className={styles.fieldset} hidden={stepByStep && step !== 1}>
          <legend>Your plans</legend>{stepByStep && locationField}{experienceField}{messageField}
        </fieldset>
        {stepByStep && step === 2 && review && <div className={styles.review}>
          <h3>Review &amp; send</h3>
          <dl>
            <dt>Your name</dt><dd>{review.name}</dd>
            <dt>Email address</dt><dd>{review.email}</dd>
            {review.phone && <><dt>Phone number</dt><dd>{review.phone}</dd></>}
            {review.location && <><dt>Proposed location</dt><dd>{review.location}</dd></>}
            {review.experience && <><dt>Experience</dt><dd>{review.experience}</dd></>}
            <dt>Your message</dt><dd>{review.message}</dd>
          </dl>
          <button type="button" className={styles.secondary} onClick={() => changeStep(0)}>Edit contact details</button>
        </div>}
      </> : <>
        <div className="form-field"><label htmlFor="enquiry-type">What’s it about?</label><div className="select-wrap"><select id="enquiry-type" name="type" value={type} onChange={(event) => setType(event.target.value)}>{enquiryTypes.map(item => <option key={item}>{item}</option>)}</select><span aria-hidden="true">⌄</span></div></div>
        {nameAndEmail}<div className="form-row">{phoneField}{locationField}</div>{experienceField}{messageField}
      </>}
      </fieldset>
      {!(stepByStep && completed) && <div className={`form-submit-row${stepByStep ? ` ${styles.navigation}` : ''}`}>
        {stepByStep && step > 0 && <button type="button" className={styles.secondary} disabled={busy} onClick={() => changeStep(step - 1)}>Back</button>}
        <button type="submit" className="button" disabled={busy || completed}>
          {!finalStep ? (step === 0 ? 'Continue' : 'Review enquiry') : staticExport ? 'Create email draft' : busy ? (localPreview ? 'Saving…' : 'Sending…') : localPreview ? 'Save locally' : 'Send enquiry'}
        </button>
        {finalStep && <p>{staticExport ? 'Your message is only sent when you send it from your email app.' : <>Prefer email? <a className={styles.email} href="mailto:info@brimburgers.com">info@brimburgers.com</a></>}</p>}
      </div>}
      {submission.kind === 'draft' && <div className="enquiry-draft-notice" role="status"><strong>Your draft is ready.</strong><p>Review your message and send it from your email app. If it hasn’t opened, <a href={submission.url}>open the draft here</a>, or email <a href="mailto:info@brimburgers.com">info@brimburgers.com</a> directly.</p></div>}
      {submission.kind === 'sent' && <div className="enquiry-draft-notice" role="status"><strong>Thank you.</strong> Your enquiry has been accepted for delivery to BRIM.</div>}
      {submission.kind === 'local' && <div className="enquiry-draft-notice" role="status"><strong>Saved locally.</strong> No email was sent to BRIM. <a href={submission.url}>Open an email draft</a> to send it yourself.</div>}
      {submission.kind === 'error' && <div className="enquiry-draft-notice" role="alert"><strong>{submission.reason}</strong><p>You can <a href={submission.url}>open an email draft</a> and send it from your email app, or email <a href="mailto:info@brimburgers.com">info@brimburgers.com</a> directly.</p></div>}
      {stepByStep && completed && <button type="button" className={styles.secondary} onClick={event => {
        event.currentTarget.form?.reset();
        changeStep(0);
      }}>Start another enquiry</button>}
    </form>
  </div>;
}
