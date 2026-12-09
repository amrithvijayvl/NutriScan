import ReactTestRenderer, { act } from 'react-test-renderer';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

import { PortionCard } from '../../src/components/product/PortionCard';
import { PortionComparison } from '../../src/components/comparison/PortionComparison';
import type { Product } from '../../src/services/openFoodFacts/types';

function getAllText(node: unknown): string {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(getAllText).join(' ').replace(/\s+/g, ' ');
  const obj = node as { children?: unknown[]; props?: { children?: unknown } };
  const children = obj.children ?? (Array.isArray(obj.props?.children) ? obj.props?.children : [obj.props?.children]);
  if (!children || !Array.isArray(children)) return '';
  return children.map(getAllText).join(' ').replace(/\s+/g, ' ');
}

function render(element: React.ReactElement): ReactTestRenderer.ReactTestRenderer {
  let renderer!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    renderer = ReactTestRenderer.create(element);
  });
  return renderer;
}

const nutrition = { energyKcal: 530, sugars: 56, fat: 30, saturatedFat: 18, salt: 0.25 };
const bar: Product = {
  barcode: '7622210449283',
  name: 'Dairy Milk',
  allergens: [],
  nutrition,
  packAmount: 40,
  amountUnit: 'g',
};
const box: Product = {
  barcode: '5000159484695',
  name: 'KitKat box',
  allergens: [],
  nutrition,
  servingAmount: 20.7,
  servingSizeText: '1 finger (20.7 g)',
  packAmount: 320,
  amountUnit: 'g',
};
const noData: Product = { barcode: '1111111111116', name: 'Unknown size', allergens: [], nutrition };

describe('Portion UI', () => {
  it('PortionCard shows the automatic portion without any toggle', () => {
    const text = getAllText(render(<PortionCard product={box} />).toJSON());
    expect(text).toContain('In one serving (20.7 g)');
    expect(text).toContain('about 15.5 servings');
    expect(text).toContain('Sugar');
  });

  it('PortionCard renders nothing when no reliable portion exists', () => {
    expect(render(<PortionCard product={noData} />).toJSON()).toBeNull();
  });

  it('PortionComparison explains the size gap and marks missing serving data', () => {
    const text = getAllText(render(<PortionComparison products={[bar, box, noData]} />).toJSON());
    expect(text).toContain("What you'd actually eat");
    expect(text).toContain('KitKat box is about 8× larger than Dairy Milk');
    expect(text).toContain('If you eat the whole pack (40 g)');
    expect(text).toContain('Serving size not available');
  });

  it('PortionComparison renders nothing when no product has portion data', () => {
    expect(render(<PortionComparison products={[noData, noData]} />).toJSON()).toBeNull();
  });
});
