import metaData from '../block.json';
import save from './save';
import saveV1 from './deprecated/v1';

/**
 * Older saved markup for the WhatsApp button block.
 *
 * v1 built the wa.me link straight from the raw attributes, so a number entered
 * with spaces or a leading "+" produced a broken link and the prefilled message
 * was never URL-encoded. Keeping the old save() here lets WordPress recognise
 * and silently upgrade those posts instead of flagging them as invalid.
 *
 * The colour defaults moved from #118c7e / #0b5a51 to #0b5a51 / #084840 so white
 * text meets WCAG AA (4.13:1 → 8.09:1). The saved markup holds the colours, so a
 * block that kept the old defaults would no longer match save() with the new
 * ones. The entries with OLD_COLORS recognise those blocks (current and v1
 * markup) and keep their colours: they are written into the block's attributes
 * on upgrade, so nothing changes on the page.
 */
const OLD_COLORS = {
	bgColor: '#118c7e',
	bgHoverColor: '#0b5a51',
	iconColor: '#118c7e',
	iconHoverColor: '#0b5a51',
	buttonBorder: { ...metaData.attributes.buttonBorder.default, color: '#118c7e' },
};

const oldColorAttributes = Object.fromEntries(
	Object.entries(metaData.attributes).map(([name, def]) =>
		name in OLD_COLORS ? [name, { ...def, default: OLD_COLORS[name] }] : [name, def]
	)
);

export default [
	{
		attributes: oldColorAttributes,
		save,
	},
	{
		attributes: metaData.attributes,
		save: saveV1,
	},
	{
		attributes: oldColorAttributes,
		save: saveV1,
	},
];
