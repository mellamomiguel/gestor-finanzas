export function createId(): string {
  const timestamp = Date.now().toString(16).padStart(12, '0');
  const random = 'xxxxxxxxxxxx4xxxyxxxxxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
    const value = Math.floor(Math.random() * 16);
    const nibble = character === 'x' ? value : (value & 0x3) | 0x8;
    return nibble.toString(16);
  });

  return `${timestamp.slice(0, 8)}-${timestamp.slice(8)}-4${random.slice(1, 4)}-${random.slice(4, 8)}-${random.slice(8)}`;
}
