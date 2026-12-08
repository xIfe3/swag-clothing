type StoreProfile = {
  name: string;
  supportEmail: string;
  whatsappNumber: string;
};

export function getDefaultLegalPolicies(profile?: StoreProfile) {
  const brandName = profile?.name.trim() || "SWAG";
  const supportEmail =
    profile?.supportEmail.trim() || "[Customer Support Email to be configured]";
  const contactNumber =
    profile?.whatsappNumber.trim() || "[Contact Number to be configured]";

  return {
    terms: `# TERMS OF SALE
**Last Updated:** 8 December 2026

These Terms of Sale govern purchases made through **${brandName}**, accessible at [Production website URL to be confirmed].

By placing an order through our website, you agree to these Terms of Sale. Please read them carefully before making a purchase.

### 1. About Us
${brandName} ("we", "us", or "our") is a clothing and fashion retail business operating in Nigeria.

Our business details are:

- Business Name: [Registered Business Name to be confirmed]
- Trading Name: ${brandName}
- Business Address: [Business Address to be provided]
- Email: ${supportEmail}
- Telephone: ${contactNumber}
- Website: [Production website URL to be confirmed]

### 2. Products and Descriptions
We make reasonable efforts to ensure that product descriptions, images, prices, colours, sizes and other details displayed on our website are accurate.

Please note that:

- Actual product colours may vary slightly depending on your device's display settings.
- Minor variations in fabric, texture or appearance may occur.
- Product measurements are provided as accurately as possible, but slight variations may exist.
- Product availability may change without prior notice.

We reserve the right to correct genuine errors in product descriptions, availability or pricing, subject to applicable consumer protection laws.

### 3. Pricing and Payments
All product prices are displayed in Nigerian naira (NGN) unless otherwise stated.

The price payable for an order will be clearly displayed before checkout is completed.

Additional charges, including delivery fees, applicable taxes and other costs, will be disclosed before payment.

We accept payments through Paystack. The payment methods available through Paystack will be shown during checkout.

Orders are processed after payment has been successfully confirmed.

We do not request or store customers' complete payment card details. Card payments are handled by our authorised payment service provider.

### 4. Order Placement and Confirmation
Customers may place orders through our website by selecting their preferred products, sizes, quantities and delivery information.

After placing an order, customers will receive an order confirmation through the contact channel provided at checkout.

An order confirmation acknowledges receipt of your order. Acceptance and processing of the order will be subject to payment verification and product availability.

We reserve the right to decline or cancel an order where:

- A product is unavailable.
- A pricing or listing error has occurred.
- Payment cannot be verified.
- There is reasonable suspicion of fraudulent activity.

Where payment has already been received for an order that we cannot fulfil, an appropriate refund will be issued in accordance with applicable law.

### 5. Shipping and Delivery
We currently deliver within Nigeria to destinations available at checkout.

Delivery fees and estimated delivery periods will be displayed during checkout or communicated before the order is finalised.

Our estimated delivery period is [Delivery period to be confirmed before publication].

Please note:

- Delivery periods are estimates and may vary due to circumstances beyond our reasonable control.
- Customers must provide accurate delivery addresses and contact details.
- Customers may be contacted by our delivery partners to coordinate delivery.
- Additional delivery charges resulting from incorrect addresses or requested changes may apply where disclosed and agreed upon.

If we anticipate a significant delivery delay, we will notify the affected customer and provide appropriate options in accordance with applicable law.

### 6. Returns, Exchanges and Refunds
We want customers to be satisfied with their purchases.

Customers may request a return or exchange where an item:

- Is defective or damaged upon delivery.
- Is materially different from its description.
- Is the wrong product, size or item supplied due to our error.
- Otherwise qualifies for a return under applicable consumer protection laws.

Customers should contact us through ${supportEmail} or the [Contact page](/contact) within [Return request period to be confirmed before publication] of receiving their order, providing their order number and a description of the issue.

Where reasonably necessary, we may request photographs or other information to assess the request.

**Conditions for voluntary returns:**

For returns based solely on a change of mind or preference, where permitted by law, items should:

- Be unworn and unused.
- Be in their original condition.
- Have original tags and packaging where applicable.
- Not show signs of damage caused after delivery.

These conditions do not remove any statutory rights relating to defective, misdescribed or otherwise non-conforming products.

**Refunds:**

Approved refunds will be processed using the original payment method where reasonably possible.

Refund processing times may depend on the relevant payment provider or financial institution.

Where we are responsible for an issue, applicable refunds and associated costs will be handled in accordance with consumer protection laws.

**Exchanges:**

Exchanges are subject to product availability. If the requested replacement is unavailable, we will communicate the available refund or alternative arrangements.

Nothing in this section limits any non-excludable rights customers have under applicable law.

### 7. Order Cancellations
Customers may request cancellation of an order before it has been dispatched by contacting our customer support team.

Cancellation requests made after dispatch may be handled under our returns procedure, subject to applicable law.

Where an order cannot be fulfilled or is cancelled in circumstances requiring a refund, the appropriate refund will be provided.

### 8. Promotional Offers and Discounts
From time to time, we may offer discounts, promotional codes, seasonal sales or special offers.

Promotional offers:

- May be subject to specific eligibility requirements.
- May have expiry dates.
- May apply only to selected products.
- Cannot be exchanged for cash unless required by law.

Any material restrictions or conditions will be communicated alongside the relevant promotion.

### 9. Intellectual Property
All content on this website, including logos, photographs, product images, graphics, designs, text, branding and other materials, belongs to ${brandName} or its respective licensors unless otherwise stated.

No content may be reproduced, distributed, modified or commercially used without prior written permission from the relevant rights holder.

### 10. Limitation of Liability
We are committed to providing products and services in accordance with applicable laws and reasonable commercial standards.

Nothing in these Terms excludes or limits liability where such exclusion or limitation is prohibited by law, including liability relating to fraud, misrepresentation, negligence or statutory consumer rights.

We are not responsible for delays or disruptions caused by circumstances reasonably beyond our control, provided we comply with our applicable legal obligations.

### 11. Privacy and Personal Information
We collect and process personal information in accordance with our Privacy Policy and applicable data protection legislation.

By using our website, you acknowledge that you have been given access to our [Privacy Policy](/privacy).

Where consent is legally required, we will obtain it separately and appropriately.

### 12. Changes to These Terms
We may update these Terms of Sale periodically to reflect changes in our business operations, website functionality or applicable laws.

Updated terms will be published on this website with a revised effective date.

Changes will not retrospectively remove rights or obligations that have already accrued under an existing transaction.

### 13. Governing Law and Disputes
These Terms of Sale shall be governed by the laws of the Federal Republic of Nigeria, where Nigeria is the applicable operating jurisdiction.

We encourage customers to contact us first so that complaints and disputes can be resolved fairly and promptly.

Nothing in this section prevents customers from exercising their rights before the appropriate regulatory authorities or courts.

### 14. Contact Information
For questions, complaints, returns, exchanges or other enquiries relating to these Terms of Sale, please contact:

**${brandName}**

Email: ${supportEmail}

Telephone: ${contactNumber}

Address: [Business Address to be provided]

Website: [Production website URL to be confirmed]`,
    privacy: `# PRIVACY POLICY
**Last Updated:** 8 December 2026

At **${brandName}**, we respect your privacy and are committed to protecting your personal information.

This Privacy Policy explains how we collect, use, store, disclose and protect personal information when you visit our website, create an account, place an order or interact with our services.

This policy is intended to comply with the Nigeria Data Protection Act 2023 and other applicable data protection laws.

### 1. Who We Are
The organisation responsible for processing your personal information is:

- Business Name: [Registered Business Name to be confirmed]
- Trading Name: ${brandName}
- Website: [Production website URL to be confirmed]
- Email: ${supportEmail}
- Business Address: [Business Address to be provided]

For the purposes of applicable data protection legislation, ${brandName} acts as the data controller in relation to personal information collected through its website, except where another organisation independently determines the purposes and means of processing.

### 2. Personal Information We Collect
Depending on how you interact with our website, we may collect the following categories of information:

**A. Personal Identification Information**

- Full name.
- Email address.
- Telephone number.
- Billing address.
- Delivery address.

**B. Order and Transaction Information**

- Products purchased.
- Selected sizes and quantities.
- Order history.
- Payment status.
- Transaction references.
- Delivery information.

We do not intend to collect or store complete payment card details. Card payments are handled by our authorised payment service providers.

**C. Account Information**

Where customer accounts are available, we may collect:

- Account login details.
- Account preferences.
- Saved addresses.
- Order history.

**D. Technical Information**

When you visit our website, we may automatically collect:

- IP address.
- Browser type.
- Device information.
- Operating system.
- Website usage information.
- Cookies and similar tracking information, where enabled.

### 3. How We Use Your Information
We use collected information for legitimate business purposes, including:

- Processing and fulfilling customer orders.
- Confirming payments and transactions.
- Arranging product delivery.
- Communicating order updates.
- Responding to enquiries and complaints.
- Managing customer accounts.
- Improving our website and shopping experience.
- Detecting and preventing fraud.
- Maintaining business and transaction records.
- Complying with applicable legal obligations.

We will not use personal information for purposes incompatible with those disclosed to customers unless we have an appropriate lawful basis.

### 4. Lawful Basis for Processing
Under applicable data protection legislation, we process personal information using appropriate lawful bases.

Depending on the circumstances, these may include:

**Contractual necessity:** Processing information required to fulfil an order, arrange delivery or provide requested services.

**Legal obligations:** Processing information required to comply with applicable laws, accounting requirements and regulatory obligations.

**Legitimate interests:** Processing information for reasonable business purposes, such as website security, fraud prevention and service improvement, provided those interests do not override customers' rights and freedoms.

**Consent:** Processing information where consent is legally required, including certain marketing communications and optional tracking technologies.

Customers may withdraw consent at any time where processing is based on consent. Withdrawal does not affect the lawfulness of processing carried out before withdrawal.

### 5. Sharing Your Information
We do not sell customers' personal information.

However, we may share relevant information with trusted third parties where necessary to operate our business.

These may include:

- **Payment providers:** To securely process customer payments.
- **Delivery companies:** To deliver purchased products.
- **Website hosting providers:** To maintain our website and infrastructure.
- **Analytics providers:** To understand website performance and improve our services.
- **Customer communication platforms:** To send order notifications and respond to enquiries.
- **Professional advisers and regulators:** Where disclosure is necessary to comply with legal obligations or protect legitimate interests.

Third parties receiving personal information are expected to handle it in accordance with applicable privacy and security requirements.

### 6. Cookies and Tracking Technologies
Our website may use cookies and similar technologies to improve functionality and understand how visitors interact with the website.

Cookies may be used for:

- Essential website functionality.
- Shopping cart management.
- Remembering customer preferences.
- Website analytics.
- Marketing and advertising, where enabled.

You may manage cookies through your browser settings or our cookie preference controls, where available.

Where required by law, we will obtain consent before using non-essential cookies or similar tracking technologies.

### 7. Data Storage and Security
We take reasonable technical and organisational measures to protect personal information against unauthorised access, disclosure, alteration, loss or destruction.

These measures may include:

- Secure website connections.
- Restricted access to customer information.
- Secure hosting infrastructure.
- Access controls and authentication.
- Appropriate third-party service providers.

Although we take reasonable steps to protect information, no electronic transmission or storage system can be guaranteed to be completely secure.

### 8. Data Retention
We retain personal information only for as long as reasonably necessary to fulfil the purposes for which it was collected, including legal, accounting, regulatory and dispute-resolution requirements.

When personal information is no longer required, we will take reasonable steps to securely delete, anonymise or otherwise dispose of it.

Specific retention periods may vary depending on the type of information and applicable legal obligations.

### 9. International Data Transfers
Some of our service providers may process or store information outside Nigeria.

Where personal information is transferred internationally, we will take appropriate steps to ensure that the transfer complies with applicable data protection legislation and that suitable safeguards are in place.

### 10. Your Privacy Rights
Subject to applicable law, you may have the right to:

- Request access to personal information we hold about you.
- Request correction of inaccurate or incomplete information.
- Request deletion of personal information in appropriate circumstances.
- Request restriction of certain processing activities.
- Object to certain processing activities.
- Request information about how your data is being processed.
- Request a copy of your personal information in a portable format where applicable.
- Withdraw consent where processing relies on consent.
- Lodge a complaint with the Nigeria Data Protection Commission.

To exercise these rights, contact us using the details provided below.

We may need to verify your identity before processing certain requests.

### 11. Marketing Communications
We may send promotional emails, newsletters, product announcements and special offers where permitted by applicable law.

You can unsubscribe from marketing emails using the unsubscribe link included in the communication or by contacting us directly.

Unsubscribing from promotional communications will not prevent us from sending essential transactional messages relating to your orders, payments or account.

### 12. Children's Privacy
Our website is not specifically directed at children.

We do not knowingly collect personal information from children in circumstances where doing so would violate applicable data protection or child protection laws.

Where parental or guardian involvement is legally required, we will take appropriate steps to comply.

### 13. Third-Party Websites
Our website may contain links to third-party websites, payment platforms or external services.

We are not responsible for the privacy practices, content or security arrangements of independent third-party websites.

Customers are encouraged to review the privacy policies of those services before providing personal information.

### 14. Changes to This Privacy Policy
We may update this Privacy Policy periodically to reflect changes in our business practices, technology, legal requirements or website functionality.

Any updates will be published on this page alongside a revised Last Updated date.

### 15. Contact Us
If you have questions about this Privacy Policy, wish to exercise your privacy rights or have concerns about how your personal information is handled, please contact:

**${brandName}**

Privacy Contact: [Privacy Contact Name or Department to be confirmed]

Email: ${supportEmail}

Telephone: ${contactNumber}

Business Address: [Business Address to be provided]

You also have the right to lodge a complaint with the Nigeria Data Protection Commission where applicable.

Website: [Nigeria Data Protection Commission](https://ndpc.gov.ng/)`,
  };
}
