export interface TextSegment {
	text: string;
	bold: boolean;
	italic: boolean;
}

// Parse markup sederhana: ***tebal-miring***, **tebal**, dan *miring*
// Menghasilkan segmen terstruktur yang aman (tanpa @html) untuk Preview, PDF, dan Word
export function parseInlineFormatting(input: string): TextSegment[] {
	if (!input) return [];

	const segments: TextSegment[] = [];
	const regex = /(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|\*[^*]+\*)/g;
	let lastIndex = 0;
	let match: RegExpExecArray | null;

	while ((match = regex.exec(input)) !== null) {
		if (match.index > lastIndex) {
			segments.push({
				text: input.slice(lastIndex, match.index),
				bold: false,
				italic: false
			});
		}

		const token = match[0];
		if (token.startsWith('***') && token.endsWith('***')) {
			segments.push({ text: token.slice(3, -3), bold: true, italic: true });
		} else if (token.startsWith('**') && token.endsWith('**')) {
			segments.push({ text: token.slice(2, -2), bold: true, italic: false });
		} else if (token.startsWith('*') && token.endsWith('*')) {
			segments.push({ text: token.slice(1, -1), bold: false, italic: true });
		}

		lastIndex = regex.lastIndex;
	}

	if (lastIndex < input.length) {
		segments.push({
			text: input.slice(lastIndex),
			bold: false,
			italic: false
		});
	}

	return segments;
}
