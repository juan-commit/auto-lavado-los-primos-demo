// Completa las URL públicas del prospecto. Deja vacíos los canales que no tenga.
const socialLinks = {
  facebook: '',
  messenger: '',
  instagram: '',
  tiktok: '',
};

document.querySelectorAll('[data-social]').forEach(link => {
  const url = socialLinks[link.dataset.social];
  if (!url) return;
  link.href = url;
  link.hidden = false;
});
