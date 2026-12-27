const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2,
})

/** The API sends integer paise; convert only for display. */
export const formatPaise = (paise) => rupees.format(paise / 100)
