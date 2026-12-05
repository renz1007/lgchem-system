export function Footer({
  companyName = 'LGChem Trading & Manufacturing. All rights reserved.',
}) {
  const year = new Date().getFullYear();

  return (
    <footer className="footer">
      &copy; <span id="footerYear">{year}</span> {companyName}
    </footer>
  );
}
