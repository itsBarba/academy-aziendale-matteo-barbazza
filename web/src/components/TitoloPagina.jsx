// Titolo delle pagine riservate; children sono gli eventuali bottoni a destra.
function TitoloPagina({ titolo, descrizione, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold">{titolo}</h1>
        {descrizione && <p className="text-muted-foreground">{descrizione}</p>}
      </div>
      {children}
    </div>
  );
}

export default TitoloPagina;
