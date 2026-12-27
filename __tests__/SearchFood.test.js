/* eslint-disable no-undef */
import { render, fireEvent } from '@testing-library/react-native';
import { SearchFood } from '../components/SearchFood';
import { DataScanner } from 'react-native-data-scanner';
import { Alert } from 'react-native';
require('dotenv').config();

jest.mock('react-native-data-scanner', () => ({
  DataScanner: { scanBarcode: jest.fn() },
}));
const props = {
  date: '2023-01-01',
};

const searchResult = {
  fdcId: 123,
  description: 'Cheddar Cheese',
  brandName: 'Test Brand',
  servingSize: 28,
  servingSizeUnit: 'g',
  householdServingFullText: '1 slice',
  foodNutrients: [
    { nutrientName: 'Protein', value: 7 },
    { nutrientName: 'Carbohydrate, by difference', value: 1 },
    { nutrientName: 'Total lipid (fat)', value: 9 },
  ],
};

async function renderSearchFood() {
  return render(<SearchFood date={props.date} />);
}

beforeEach(() => {
  global.mockPush.mockClear();
});

it('renders the search field and button', async () => {
  const { getByPlaceholderText, getByText } = await renderSearchFood();

  expect(getByPlaceholderText('Cheese')).toBeTruthy();
  expect(getByText('Search')).toBeTruthy();
});

it('searches the API and displays returned food details', async () => {
  const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: true,
    json: async () => ({ foods: [searchResult] }),
  });
  const { getByPlaceholderText, getByText } = await renderSearchFood();

  await fireEvent.changeText(getByPlaceholderText('Cheese'), 'cheddar');
  await fireEvent.press(getByText('Search'));

  expect(fetchMock).toHaveBeenCalledWith(
    expect.stringContaining(`${process.env.SEARCH_URL}?query=cheddar`),
    expect.objectContaining({ signal: expect.anything() }),
  );
  expect(getByText('Cheddar Cheese')).toBeTruthy();
  expect(getByText('Test Brand')).toBeTruthy();
  expect(getByText('28.00 g')).toBeTruthy();
  expect(getByText('1.96')).toBeTruthy();
  expect(getByText('0.28')).toBeTruthy();
  expect(getByText('2.52')).toBeTruthy();
});

it('opens the selected food in AddFood', async () => {
  jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: true,
    json: async () => ({ foods: [searchResult] }),
  });
  const { getByPlaceholderText, getByText } = await renderSearchFood();

  await fireEvent.changeText(getByPlaceholderText('Cheese'), 'cheddar');
  await fireEvent.press(getByText('Search'));
  await fireEvent.press(getByText('Cheddar Cheese'));

  expect(mockPush).toHaveBeenCalledWith('AddFood', {
    page: 'edit',
    food: searchResult,
    isNew: true,
    date: props.date,
    isCustom: false,
  });
});

it('renders no results when the search response has no foods', async () => {
  jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: true,
    json: async () => ({ foods: [] }),
  });
  const { getByPlaceholderText, getByText, queryByText } =
    await renderSearchFood();

  await fireEvent.changeText(getByPlaceholderText('Cheese'), 'unknown food');
  await fireEvent.press(getByText('Search'));

  expect(queryByText('Cheddar Cheese')).toBeNull();
});

it('shows an error for an unsuccessful text search response', async () => {
  jest.spyOn(global, 'fetch').mockResolvedValue({ ok: false, status: 502 });
  const { getByPlaceholderText, getByText } = await renderSearchFood();
  await fireEvent.changeText(getByPlaceholderText('Cheese'), 'cheddar');
  await fireEvent.press(getByText('Search'));
  expect(
    getByText('Search failed. Check your connection and try again.'),
  ).toBeTruthy();
});

it('keeps existing results when the scanner is canceled', async () => {
  DataScanner.scanBarcode.mockRejectedValue(
    new Error('Barcode scan was canceled.'),
  );
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: true,
    json: async () => ({ foods: [searchResult] }),
  });
  const { getByPlaceholderText, getByText, getByLabelText } =
    await renderSearchFood();
  await fireEvent.changeText(getByPlaceholderText('Cheese'), 'cheddar');
  await fireEvent.press(getByText('Search'));
  await fireEvent.press(getByLabelText('Scan barcode'));
  expect(getByText('Cheddar Cheese')).toBeTruthy();
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(alert).not.toHaveBeenCalled();
});

it('explains when the scanner is unavailable', async () => {
  DataScanner.scanBarcode.mockRejectedValue(new Error('Scanner unavailable'));
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const { getByLabelText } = await renderSearchFood();
  await fireEvent.press(getByLabelText('Scan barcode'));
  expect(alert).toHaveBeenCalledWith(
    'Scanner unavailable',
    'Check camera access or enter the food name manually.',
  );
});

it('normalizes a scanned barcode and displays only exact product-code matches', async () => {
  const exactMatch = {
    ...searchResult,
    fdcId: 456,
    description: 'Scanned Cheddar',
    gtinUpc: '0012345678905',
  };
  const fuzzyMatch = {
    ...searchResult,
    fdcId: 789,
    description: 'Unrelated Fuzzy Result',
    gtinUpc: '0098765432100',
  };
  DataScanner.scanBarcode.mockResolvedValue({
    format: 'ean-13',
    value: '0-12345 67890-5',
  });
  const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: true,
    json: async () => ({ foods: [fuzzyMatch, exactMatch] }),
  });
  const { getByLabelText, getByText, queryByText } = await renderSearchFood();

  await fireEvent.press(getByLabelText('Scan barcode'));

  expect(fetchMock).toHaveBeenCalledWith(
    expect.stringContaining(
      `${process.env.SEARCH_URL}?query=12345678905&pageSize=20&dataType=Branded`,
    ),
    expect.objectContaining({ signal: expect.anything() }),
  );
  expect(getByText('Scanned Cheddar')).toBeTruthy();
  expect(queryByText('Unrelated Fuzzy Result')).toBeNull();
});

it('shows no results when barcode search returns only fuzzy non-matches', async () => {
  DataScanner.scanBarcode.mockResolvedValue({
    format: 'ean-13',
    value: '1234567890123',
  });
  jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: true,
    json: async () => ({ foods: [searchResult] }),
  });
  const { getByLabelText, getByText, queryByText } = await renderSearchFood();

  await fireEvent.press(getByLabelText('Scan barcode'));

  expect(
    getByText('No product found for this barcode. Try searching by name.'),
  ).toBeTruthy();
  expect(queryByText('Cheddar Cheese')).toBeNull();
});

it('shows an error when barcode lookup fails', async () => {
  DataScanner.scanBarcode.mockResolvedValue({
    format: 'ean-13',
    value: '1234567890123',
  });
  jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: false,
    json: async () => ({ error: 'Provider unavailable' }),
  });
  const { getByLabelText, getByText } = await renderSearchFood();

  await fireEvent.press(getByLabelText('Scan barcode'));

  expect(
    getByText('Search failed. Check your connection and try again.'),
  ).toBeTruthy();
});
