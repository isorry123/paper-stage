/** Gives a file to the person: the iPad's share sheet where there is one, otherwise a download. Call it inside a tap. */
export async function handOver(file: File): Promise<'done' | 'cancelled'> {
  // Safari hides sharing on the local test address, and other browsers refuse kinds of files they don't know.
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return 'done'; }
    catch (e) { if ((e as Error).name === 'AbortError') return 'cancelled'; }
  }
  const url = URL.createObjectURL(file), link = document.createElement('a');
  link.href = url; link.download = file.name;
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return 'done';
}
