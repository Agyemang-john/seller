// useProductForm.js
import { useState, useEffect } from "react";
import dayjs from "dayjs";
import { createAxiosClient } from "@/utils/clientFetch";
import { slugify } from "@/components/Functions";
import { validateImage, validateVideo, squareifyImage  } from "./fileValidators";
import { galleryFromApi } from "./galleryUploads";
import { newSection } from "./form/infoSectionRules";
import Swal from 'sweetalert2';


export const useProductForm = (id = null) => {
  const axiosClient = createAxiosClient();

  const [value, setValue] = useState(0);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [colors, setColors] = useState([]);
  const [sizes, setSizes] = useState([]);
  // Option types a version can differ by (backend product/variations.py).
  const [variationOptions, setVariationOptions] = useState(null);
  const [regions, setRegions] = useState([]);
  const [deliveryOptions, setDeliveryOptions] = useState([]);
  const [imagePreview, setImagePreview] = useState(null);
  const [videoPreview, setVideoPreview] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedBrand, setSelectedBrand] = useState(null);
  const [images, setImages] = useState([]);
  const [variants, setVariants] = useState([]);
  const [variantImagePreviews, setVariantImagePreviews] = useState({});
  const [fieldOptions, setFieldOptions] = useState([]);
  const [formErrors, setFormErrors] = useState({});
  const [product, setProduct] = useState(null);
  const [deliveryError, setDeliveryError] = useState('');
  // Editing: true until the saved product has loaded; loadError if it didn't.
  const [loading, setLoading] = useState(!!id);
  const [loadError, setLoadError] = useState('');

  const [formData, setFormData] = useState({
    available_in_regions: [],
    title: "",
    slug: "",
    sub_category: "",
    variant: "None",
    // What versions differ by, in order: [{ key, label }] (Colour, Flavour...).
    variation_axes: [],
    brand: "",
    // Empty, not a sample value: a pre-filled price gets published by mistake.
    price: "",
    old_price: "",
    // What one unit costs the seller (private; profit report). Empty = not given.
    unit_cost: "",
    features: "",
    description: "",
    // Product information sections the seller names: [{ key, title, body }] (form/InfoSections.jsx).
    info_sections: [],
    delivery_returns: "",
    total_quantity: "",
    seller_sku: "",
    gtin: "",
    weight: "",
    volume: "",
    mfd: null,
    life: "",
    return_period_days: "",
    product_type: "new",
    // Ways shoppers may pay (form/PaymentSection.jsx); deposit_percent 0 = no part payment.
    accepts_full: true,
    accepts_cod: false,
    deposit_percent: 0,
    // Imported / made to order (backend product/sourcing.py). Days.
    fulfilment_type: "in_stock",
    sourcing_min_days: 0,
    sourcing_max_days: 0,
    sourced_from: "",
    delivery_options: [],
    image: null,
    video: null,
    variants: [],
  });

  useEffect(() => {
    if (formData.title) {
      setFormData((prev) => ({
        ...prev,
        slug: slugify(formData.title),
      }));
    }
  }, [formData.title]);

  useEffect(() => {
    fetchProductData();
  }, []);

  useEffect(() => {
    if (id) {
      fetchProductById(id);
    }
  }, [id]);

  const fetchProductData = async () => {
    try {
      const response = await axiosClient.get("/api/v1/vendor/product-related-data/");
      const data = response.data;
      setCategories(data.sub_categories);
      setBrands(data.brands);
      setColors(data.colors);
      setSizes(data.sizes);
      setVariationOptions(data.variation_options || null);
      setRegions(data.regions);
      setDeliveryOptions(data.delivery_options);
    } catch (err) {
      console.error("Error fetching product data:", err);
    }
  };

  const fetchProductById = async (productId) => {
    try {
      const response = await axiosClient.get(`/api/v1/vendor/products/${productId}/`);
      const data = response.data;

      const formattedOptions = data.delivery_options.map((option) => ({
        id: option.id,
        deliveryOptionId: option.delivery_option.id,
        default: option.default,
      }));

      const formattedImages = data.p_images.map((img) => ({
        id: img.id,
        file: null,
        previewUrl: img.images,
      }));

      // For formData.variants: image is null
      const formattedVariants = data.variants.map((v) => ({
        id: v.id,
        title: v.title || "",
        options: v.options || {},
        image: v.image || null, // Keep null for formData
        quantity: v.quantity || 1,
        price: v.price || 0,
        seller_sku: v.seller_sku || '',
      }));

      // For variants state: image holds URLs for display
      const formattedForVariants = data.variants.map((v) => ({
        id: v.id,
        title: v.title || "",
        options: v.options || {},
        image: v.image || null, // URL for existing variants
        quantity: v.quantity || 1,
        price: v.price || 0,
        seller_sku: v.seller_sku || '',
        key: `v${v.id}`,
        gallery: galleryFromApi(v.gallery),
      }));

      const newFormData = {
        available_in_regions: data.available_in_regions,
        title: data.title,
        slug: data.slug,
        sub_category: data.sub_category,
        variant: data.variant,
        variation_axes: (data.variation_axes || []).map(({ key, label }) => ({ key, label })),
        brand: data.brand,
        price: data.price,
        old_price: data.old_price,
        unit_cost: data.unit_cost ?? "",
        features: data.features,
        description: data.description,
        info_sections: (data.info_sections || []).map((s) => newSection(s.title, s.body)),
        delivery_returns: data.delivery_returns,
        total_quantity: data.total_quantity,
        seller_sku: data.seller_sku || '',
        gtin: data.gtin || '',
        weight: data.weight,
        volume: data.volume,
        mfd: data.mfd ? dayjs(data.mfd) : null,
        life: data.life ?? '',
        return_period_days: data.return_period_days ?? '',
        accepts_full: data.accepts_full ?? true,
        accepts_cod: !!data.accepts_cod,
        deposit_percent: data.deposit_percent || 0,
        product_type: data.product_type || 'new',
        fulfilment_type: data.fulfilment_type || 'in_stock',
        sourcing_min_days: data.sourcing_min_days || 0,
        sourcing_max_days: data.sourcing_max_days || 0,
        sourced_from: data.sourced_from || '',
        delivery_options: formattedOptions,
        image: null,
        video: null,
        variants: formattedVariants,
      };

      setFormData(newFormData);

      setVariants(formattedForVariants);

      setImagePreview(data.image);
      setVideoPreview(data.video);

      const initialVariantPreviews = {};
      formattedForVariants.forEach((variant, index) => {
        if (variant.image) {
          initialVariantPreviews[index] = variant.image; // URL for display
        }
      });
      setVariantImagePreviews(initialVariantPreviews);

      setFieldOptions(formattedOptions.length ? formattedOptions : [{ id: null, deliveryOptionId: "", default: false }]);
      setImages(formattedImages);
      setProduct(data);
      setSelectedCategory(categories.find((c) => c.id === data.sub_category) || null);
      setSelectedBrand(brands.find((b) => b.id === data.brand) || null);
    } catch (err) {
      console.error("Error fetching product by ID:", err);
      const status = err?.response?.status;
      setLoadError(status === 404
        ? "This product doesn't exist, or it belongs to another store."
        : status >= 500
          ? 'Something went wrong on our side while loading this product. Please try again in a moment.'
          : err?.response
            ? 'The product could not be loaded. Please try again.'
            : 'The product could not be loaded. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (product && categories.length > 0 && brands.length > 0) {
      const cat = categories.find((c) => c.id === product.sub_category);
      const br = brands.find((b) => b.id === product.brand);
      setSelectedCategory(cat || null);
      setSelectedBrand(br || null);
      setFormData((prev) => {
        const updated = {
          ...prev,
          sub_category: product.sub_category,
          brand: product.brand,
        };
        return updated;
      });
    }
  }, [product, categories, brands]);

 const handleFileChange = async (event, field = "image") => {
    const file = event.target.files[0];
    if (!file) {
      setFormData((prev) => ({ ...prev, [field]: null }));
      if (field === "image") setImagePreview(null);
      if (field === "video") setVideoPreview(null);
      return;
    }

    let validation;
    let fileToStore = file; // ← will be replaced for images

    if (field === "image") {
      // ✅ Auto-correct to square before validating
      fileToStore = await squareifyImage(file, "pad", "#FFFFFF");

      validation = await validateImage(fileToStore, {
        maxSizeMB: 2,
        // minResolution: 700,
        // maxResolution: 1200,
        checkBackground: true,
      });
    } else if (field === "video") {
      validation = await validateVideo(file, {
        maxSizeMB: 15,          // backend: ProductSerializer.PRODUCT_VIDEO_MAX_BYTES
        maxDuration: 90,
        minResolution: [640, 480],
        maxResolution: [1920, 1080],
      });
    }

    if (!validation.valid) {
      Swal.fire({
        icon: 'error',
        title: 'Invalid File',
        html: validation.errors.join('<br/>'),
      });
      return;
    }

    // ✅ Store the corrected file (squared for images, original for video)
    setFormData((prev) => ({ ...prev, [field]: fileToStore }));

    // ✅ Preview the corrected file
    const reader = new FileReader();
    reader.onloadend = () => {
      if (field === "image") setImagePreview(reader.result);
      if (field === "video") setVideoPreview(reader.result);
    };
    reader.readAsDataURL(fileToStore);
  };


  const handleTabChange = (event, newValue) => setValue(newValue);

  const handleCategoryChange = (event, selectedCategory) => {
    setSelectedCategory(selectedCategory);
    setFormData((prev) => {
      const updated = { ...prev, sub_category: selectedCategory?.id || "" };
      return updated;
    });
  };

  const handleBrandChange = (event, selectedBrand) => {
    setSelectedBrand(selectedBrand);
    setFormData((prev) => {
      const updated = { ...prev, brand: selectedBrand?.id || "" };
      return updated;
    });
  };

  const handleDateChange = (newDate) => {
    const validDate = dayjs.isDayjs(newDate) && newDate.isValid() ? newDate : null;
    setFormData((prev) => {
      const updated = { ...prev, mfd: validDate };
      return updated;
    });
  };

  const handleRegionChange = (event) => {
    const { value } = event.target;
    const selectedRegionIDs = Array.isArray(value) ? value : (typeof value === "string" ? value.split(",") : []);
    const cleanIDs = selectedRegionIDs.filter((id) => id !== "");
    setFormData((prev) => {
      const updated = { ...prev, available_in_regions: cleanIDs };
      return updated;
    });
  };

  const handleEditorChange = (field) => (value) => {
    setFormData((prev) => {
      const updated = { ...prev, [field]: value };
      return updated;
    });
  };

  const handleDeliveryOptionsChange = (options, error = "") => {
    setFieldOptions(options);
    setFormData((prev) => {
      const updated = { ...prev, delivery_options: options };
      return updated;
    });
    setDeliveryError(error);
  };

  return {
    loading,
    loadError,
    value,
    setValue,
    formData,
    setFormData,
    formErrors,
    setFormErrors,
    images,
    setImages,
    fieldOptions,
    deliveryError,
    deliveryOptions,
    regions,
    categories,
    brands,
    colors,
    sizes,
    variationOptions,
    selectedCategory,
    selectedBrand,
    imagePreview,
    videoPreview,
    variants,
    setVariants,
    variantImagePreviews,
    setVariantImagePreviews,
    handleTabChange,
    handleCategoryChange,
    handleBrandChange,
    // handleImageChange,
    handleFileChange,
    handleDateChange,
    handleRegionChange,
    handleDeliveryOptionsChange,
    handleEditorChange,
    fetchProductData,
  };
};