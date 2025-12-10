/**
 * Footer con diseño WASps original (Django)
 */
export const Footer = () => {
  return (
    <footer className="footer">
      <p>&copy; 2025 WASps - Web Application Sharing Posts</p>

      <style>{`
        .footer {
          text-align: center;
          padding: 24px 0;
          font-size: 14px;
          color: var(--color-text-secondary);
          border-top: 1px solid var(--color-border);
          background-color: var(--color-bg-dark);
          margin-top: 40px;
        }
      `}</style>
    </footer>
  )
}

export default Footer
