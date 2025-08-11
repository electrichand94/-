import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { Product, PaginatedResponse } from '../../types';
import ProductService, { ProductQueryParams } from '../../services/productService';

interface ProductState {
  products: Product[];
  currentProduct: Product | null;
  total: number;
  loading: boolean;
  error: string | null;
  searchKeyword: string;
  filters: {
    category?: string;
    shopId?: string;
    status?: string;
  };
  pagination: {
    page: number;
    limit: number;
  };
}

const initialState: ProductState = {
  products: [],
  currentProduct: null,
  total: 0,
  loading: false,
  error: null,
  searchKeyword: '',
  filters: {},
  pagination: {
    page: 1,
    limit: 20,
  },
};

export const fetchProducts = createAsyncThunk(
  'product/fetchProducts',
  async (params: ProductQueryParams, { rejectWithValue }) => {
    try {
      const response = await ProductService.getProducts(params);
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || '获取商品列表失败');
    }
  }
);

const productSlice = createSlice({
  name: 'product',
  initialState,
  reducers: {
    setSearchKeyword: (state, action) => {
      state.searchKeyword = action.payload;
    },
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    setPagination: (state, action) => {
      state.pagination = { ...state.pagination, ...action.payload };
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.loading = false;
        state.products = action.payload.data;
        state.total = action.payload.total;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { setSearchKeyword, setFilters, setPagination, clearError } = productSlice.actions;
export default productSlice.reducer;
