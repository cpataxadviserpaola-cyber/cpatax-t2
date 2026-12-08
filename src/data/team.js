// Team shown on the Home and About pages. Source: cpataxadviser.com.
//
// featured     shown as the large founder card (one person)
// credentials  shown after the name
// seal         short credential on the portrait (leave empty for none)
// photo        portrait in public/team/; without one, the initials are shown instead
//              (team cards show it large, cropped to 4:5 around the face)
// photoZoom    optional: enlarges the photo on the team card when it was taken from further away
//              (1.25 = 25% closer), so faces look about the same size on every card
// avatar       square head-and-shoulders crop of the photo for the round picture in the bio window
// highlight    a line from the person's bio, shown as a quote
// facts        short chips on the featured card
// bio          full bio, shown in the "Read bio" window
// action       main button; `external: true` opens in a new tab
export const team = [
  {
    id: 'paola-martinez',
    featured: true,
    name: 'Paola Martinez',
    credentials: 'CPA, CFP®',
    seal: 'CPA',
    role: 'Founder & CPA, CFP®',
    initials: 'PM',
    photo: '/team/paola-martinez.webp',
    avatar: '/team/paola-martinez-avatar.webp',
    highlight:
      'Rather than serving as a once-a-year tax preparer, she acts as a trusted partner, guiding business decisions and creating structure for sustainable growth.',
    facts: ['Licensed CPA', 'CFP® professional', "Master's in Accountancy", '13+ years in tax', 'English & Spanish'],
    bio: [
      'Paola is the founder and driving force behind CPA Tax Adviser, a South Carolina Minority/Women-Owned Business Enterprise (MWBE). With over 13 years of experience in the tax preparation industry, she specializes in working with closely held businesses and their owners, providing strategic guidance that goes far beyond compliance.',
      'Her expertise also extends to foreign individuals and nonresident aliens investing in the United States, offering clients a broader, more global perspective on tax planning and financial strategy.',
      "What sets Paola apart is her combination of technical knowledge and real-world business insight. She holds an Associate's degree in Business Management, a Bachelor's degree in Engineering, and a Master's in Accountancy, a foundation that lets her understand not only the numbers but how a business truly operates.",
      'As a licensed CPA and CFP® professional, she integrates tax strategy with long-term financial planning. She helps clients become more organized, efficient, and confident in their financial direction, and also works with professionals and pre-retirees building wealth through diverse portfolios and investments.',
      'Originally from Colombia, Paola moved to the United States in 2008 and graduated with honors. She became a licensed CPA in 2022, now also holds the CFP® certification, and proudly serves clients in both English and Spanish.',
    ],
    focus: ['Closely held businesses', 'Foreign individuals & nonresident aliens', 'Professionals & pre-retirees', 'English & Spanish'],
    action: { label: 'Schedule with Paola', href: 'https://calendly.com/paolacpacfp', external: true },
  },
  {
    id: 'kari-nab',
    name: 'Kari Nab',
    credentials: '',
    seal: '',
    role: 'Admin Assistant & Tax Preparer',
    initials: 'KN',
    photo: '/team/kari-nab.webp',
    avatar: '/team/kari-nab-avatar.webp',
    highlight:
      'Clients may not always see her work directly, but they benefit from it in every return prepared with care and accuracy.',
    bio: [
      'Kari is an important part of the team, helping keep things organized while making sure tax returns are prepared accurately and on time. As an Admin Assistant and Tax Preparer, she handles each task with care, from reviewing financial details to checking income, deductions, and credits. She enjoys staying on top of the details and making sure everything is in order so clients can feel confident about their tax filings.',
      'Her helpful nature, attention to detail, and dedication make her a great addition to the team.',
    ],
    focus: ['Accurate, compliant returns', 'Income, deduction & credit review'],
    action: { label: 'Contact Our Team', href: '/contact' },
  },
  {
    id: 'annie-johnson',
    name: 'Annie Johnson',
    credentials: '',
    seal: '',
    role: 'Bookkeeper',
    initials: 'AJ',
    outsourced: true,
    photo: null,
    highlight: "Annie is the backbone of the firm's financial operations.",
    bio: [
      "With extensive experience in bookkeeping and a sharp attention to detail, Annie ensures that clients' financial records are accurate, organized, and up to date.",
      'From reconciling accounts to preparing financial reports, she provides the clarity business owners need to understand their numbers and make informed decisions.',
      'Known for her collaborative approach, Annie works closely with both clients and the team to support strong financial foundations and long-term success.',
    ],
    focus: ['Account reconciliation', 'Financial reports', 'Organized, up-to-date books'],
    action: { label: 'Discuss Your Books', href: '/contact?service=accounting' },
  },
  {
    id: 'adriana-pabon',
    name: 'Adriana Pabon',
    credentials: '',
    seal: '',
    role: 'Tax Preparer',
    initials: 'AP',
    photo: '/team/adriana-pabon.webp',
    photoZoom: 1.25,
    avatar: '/team/adriana-pabon-avatar.webp',
    highlight: 'Her structured approach helps maintain high standards in every return she supports.',
    bio: [
      'Adriana is a detail-oriented tax preparer committed to accuracy and compliance. She ensures every return is complete, organized, and aligned with current tax regulations, carefully reviewing income, deductions, and credits.',
      'With a background in administrative operations and management control, she brings strong organizational skills, precision, and reliability to her work.',
      'During the off-season, Adriana works with Yellow Oak Financial Planning, supporting financial planning processes, and she is committed to continuous learning as tax laws evolve.',
    ],
    focus: ['Tax preparation & compliance', 'Organization & review', 'Financial planning support'],
    action: { label: 'Contact Our Team', href: '/contact' },
  },
  {
    id: 'john-willson',
    name: 'John Willson',
    credentials: '',
    seal: '',
    role: 'Business Systems & Operations',
    initials: 'JW',
    outsourced: true,
    photo: null,
    highlight:
      'With a business-focused approach, John helps turn digital opportunities into meaningful connections and supports businesses in reaching their growth goals.',
    bio: [
      'John Wilson is passionate about digital marketing and website development, helping businesses build a strong online presence and connect with their audience. He works on creating and managing websites, improving online visibility through SEO, and developing digital marketing strategies that support business growth.',
    ],
    focus: ['Website Development', 'Quality Lead Generation', 'Digital Business Awareness'],
    action: { label: 'Discuss Your Business Growth', href: '/contact' },
  },
];
