import { toast } from '../store/useToastStore';

export async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast('success', 'Copied!');
  } catch {
    toast('error', 'Could not copy. Clipboard access was blocked.');
  }
}
