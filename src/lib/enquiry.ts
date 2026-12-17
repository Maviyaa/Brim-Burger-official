export const enquiryTypes = ['General enquiry', 'Feedback', 'Franchising', 'Careers', 'Press & partnerships'];

export type Enquiry = {
  type: string;
  name: string;
  email: string;
  message: string;
  phone: string;
  location: string;
  experience: string;
};

// Accept a single plain mailbox. Display names and address lists are unnecessary here.
export function isMailbox(address: string) {
  return address.length <= 200 && /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(address);
}

export function enquiryEmail(data: Enquiry) {
  const details = [`Name: ${data.name}`, `Email: ${data.email}`];
  if (data.phone) details.push(`Phone: ${data.phone}`);
  if (data.location) details.push(`${data.type === 'Franchising' ? 'Proposed location' : 'Restaurant'}: ${data.location}`);
  if (data.experience) details.push(`Experience: ${data.experience}`);
  return {
    subject: `BRIM — ${data.type}`,
    text: ['Hello BRIM,', '', data.message, '', ...details].join('\n'),
  };
}
