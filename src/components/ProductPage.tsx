import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { 
  Star, ShoppingCart, Heart, Shield, Clock, ArrowLeft, Send, CheckCircle, 
  HelpCircle, ThumbsUp, Sparkles, MessageSquare, Plus, Upload, RefreshCw
} from 'lucide-react';
import { Product, Review, ProductQuestion } from '../types';

interface ProductPageProps {
  product: Product;
  allProducts: Product[];
  onBack: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onBuyNow: (product: Product) => void;
  isFavorite: boolean;
  onToggleFavorite: (product: Product) => void;
  reviews: Review[];
  onAddReview: (review: Omit<Review, 'id' | 'date'>) => void;
  questions: ProductQuestion[];
  onAddQuestion: (q: Omit<ProductQuestion, 'id' | 'date' | 'answer'>) => void;
}

export default function ProductPage({
  product,
  allProducts,
  onBack,
  onAddToCart,
  onBuyNow,
  isFavorite,
  onToggleFavorite,
  reviews,
  onAddReview,
  questions,
  onAddQuestion
}: ProductPageProps) {
  
  const [activeImage, setActiveImage] = useState(0);
  const [is360Mode, setIs360Mode] = useState(false);
  const [rotationIndex, setRotationIndex] = useState(0); // 360° simulation frame index
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'desc' | 'specs' | 'reviews' | 'questions'>('desc');

  // Review Form States
  const [newRating, setNewRating] = useState(5);
  const [newReviewText, setNewReviewText] = useState('');
  const [uploadedReviewImages, setUploadedReviewImages] = useState<string[]>([]);
  const [reviewSubmitSuccess, setReviewSubmitSuccess] = useState(false);

  // Question Form States
  const [newQuestionText, setNewQuestionText] = useState('');
  const [questionSubmitSuccess, setQuestionSubmitSuccess] = useState(false);

  // Filter reviews and questions specifically for this product
  const productReviews = reviews.filter(r => r.productId === product.id);
  const productQuestions = questions.filter(q => q.productId === product.id);

  // Accessories that work with it: filter by related brands or complementing categories
  const accessories = allProducts.filter(p => {
    if (p.id === product.id) return false;
    if (product.category === 'Mouse' && p.category === 'Keyboards') return true;
    if (product.category === 'Keyboards' && p.category === 'Mouse') return true;
    if (product.category === 'PC Components' && p.category === 'Power') return true;
    if (product.category === 'Gaming' && p.category === 'Headsets') return true;
    return p.category === 'Phone Accessories' || p.category === 'Power';
  }).slice(0, 3);

  // Similar products
  const similarProducts = allProducts.filter(p => 
    p.category === product.category && p.id !== product.id
  ).slice(0, 3);

  // Review Submitting
  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReviewText.trim()) return;
    
    onAddReview({
      productId: product.id,
      customerName: 'Saber', // Logged in customer profile
      rating: newRating,
      text: newReviewText,
      imageUrls: uploadedReviewImages.length > 0 ? uploadedReviewImages : undefined
    });

    setReviewSubmitSuccess(true);
    setNewReviewText('');
    setUploadedReviewImages([]);
    setTimeout(() => setReviewSubmitSuccess(false), 4000);
  };

  // Question Submitting
  const handleQuestionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestionText.trim()) return;

    onAddQuestion({
      productId: product.id,
      question: newQuestionText,
      customerName: 'Saber'
    });

    setQuestionSubmitSuccess(true);
    setNewQuestionText('');
    setTimeout(() => setQuestionSubmitSuccess(false), 4000);
  };

  // Simulation of custom 360° rotating image gallery on dragging/clicking
  const handle360Rotate = () => {
    setRotationIndex((prev) => (prev + 1) % 4);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 dark:bg-[#060b08] min-h-screen text-left transition-colors duration-300" id="product-page">
      <Helmet>
        <title>{`${product.name} | ${product.brand} - Benchmark-T`}</title>
        <meta name="description" content={`${product.description.slice(0, 150)}... Buy ${product.name} by ${product.brand} in ${product.category} for only $${product.price} at Benchmark-T.`} />
        <meta name="keywords" content={`${product.name}, ${product.brand}, ${product.category}, tech, hardware, benchmark-t`} />
        {/* Open Graph / Facebook */}
        <meta property="og:type" content="product" />
        <meta property="og:title" content={`${product.name} | ${product.brand} - Benchmark-T`} />
        <meta property="og:description" content={product.description.slice(0, 200)} />
        <meta property="og:image" content={product.images?.[0] || ''} />
        <meta property="product:price:amount" content={product.price.toString()} />
        <meta property="product:price:currency" content="USD" />
        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${product.name} | ${product.brand} - Benchmark-T`} />
        <meta name="twitter:description" content={product.description.slice(0, 200)} />
        <meta name="twitter:image" content={product.images?.[0] || ''} />
      </Helmet>
      
      {/* Breadcrumbs and Back Button */}
      <div className="flex justify-between items-center mb-6">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold py-2 px-4 rounded-full border border-gray-200 dark:border-gray-800 bg-white/50 dark:bg-[#0e1712]/60 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/80 transition-all cursor-pointer"
          id="product-back-btn"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Catalog</span>
        </button>
        <span className="text-xs font-mono text-gray-400">
          Home / {product.category} / {product.brand}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12" id="product-detail-stage">
        
        {/* Gallery Module (45% Grid Width) */}
        <div className="lg:col-span-5 flex flex-col space-y-4" id="gallery-module">
          
          {/* Main Visual Stage */}
          <div className="relative aspect-square rounded-3xl overflow-hidden border border-gray-200 dark:border-gray-800/80 bg-gray-50 dark:bg-gray-900 flex items-center justify-center group shadow-md" id="main-gallery-stage">
            
            {is360Mode ? (
              /* Interactive 360° Rotate Frame Simulated Panel */
              <div 
                onClick={handle360Rotate}
                className="w-full h-full flex flex-col items-center justify-center p-6 cursor-grab active:cursor-grabbing relative"
                title="Click to spin the device 360°"
                id="360-degree-viewer"
              >
                <img
                  src={product.images[rotationIndex % product.images.length]}
                  alt={`${product.name} 360 view frame`}
                  className="w-full h-full object-cover select-none transition-all duration-300"
                  style={{ transform: `rotate(${rotationIndex * 90}deg)` }}
                />
                
                <div className="absolute inset-0 bg-cyan-500/5 animate-pulse pointer-events-none"></div>
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1 px-3 py-1 bg-black/60 backdrop-blur-md rounded-full text-[10px] text-cyan-400 font-mono">
                  <RefreshCw className="h-3 w-3 animate-spin" />
                  <span>360° ACTIVE - CLICK TO SPIN</span>
                </div>
              </div>
            ) : (
              /* Default Standard Zoom Gallery Screen */
              <div className="w-full h-full cursor-zoom-in relative overflow-hidden" id="standard-gallery-stage">
                <img
                  src={product.images[activeImage]}
                  alt={product.name}
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-125"
                  referrerPolicy="no-referrer"
                />
              </div>
            )}

            {/* Float 360 Toggle Overlay */}
            <button
              onClick={() => setIs360Mode(!is360Mode)}
              className={`absolute top-4 right-4 z-10 px-4 py-1.5 rounded-full text-[10px] font-mono font-bold tracking-wider uppercase flex items-center gap-1.5 transition-all shadow-md ${
                is360Mode 
                  ? 'bg-cyan-500 text-white animate-bounce' 
                  : 'bg-white/90 dark:bg-gray-900/90 text-gray-800 dark:text-cyan-400 border border-gray-200 dark:border-cyan-500/20'
              }`}
              id="toggle-360-btn"
            >
              <RefreshCw className="h-3 w-3" />
              <span>360° VIEW</span>
            </button>
          </div>

          {/* Sub-image carousel thumbnails */}
          {!is360Mode && (
            <div className="flex gap-2.5 overflow-x-auto pb-1" id="thumbnail-carousel">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImage(idx)}
                  className={`relative w-20 h-20 rounded-xl overflow-hidden border bg-gray-50 dark:bg-gray-900 transition-all shrink-0 ${
                    activeImage === idx 
                      ? 'border-blue-600 dark:border-cyan-400 ring-2 ring-blue-500/20' 
                      : 'border-gray-200 dark:border-gray-800 hover:border-blue-400'
                  }`}
                  id={`thumb-btn-${idx}`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Configurations & Spec Summary Module (7% Grid Width) */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6" id="product-meta-module">
          <div className="space-y-4" id="meta-main-header">
            
            {/* Top Row with Category and Stock Indicator */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-cyan-400 border border-blue-100 dark:border-blue-900/50 uppercase tracking-widest font-mono">
                {product.category}
              </span>
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <span className={`h-2.5 w-2.5 rounded-full ${product.stock > 0 ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></span>
                <span className={product.stock > 0 ? 'text-green-500' : 'text-red-500'}>
                  {product.stock > 0 ? `IN STOCK (${product.stock} units available)` : 'OUT OF STOCK'}
                </span>
              </div>
            </div>

            {/* Brand and Full Product Name */}
            <div>
              <span className="text-xs font-mono tracking-widest text-gray-400 uppercase">{product.brand}</span>
              <h1 className="text-2xl sm:text-3xl font-sans font-bold text-gray-900 dark:text-[#F8FAFC] tracking-tight mt-1 leading-tight">
                {product.name}
              </h1>
            </div>

            {/* Ratings Summary Banner */}
            <div className="flex items-center gap-2 pb-2 border-b border-gray-100 dark:border-gray-800/80">
              <div className="flex text-yellow-500">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-4 w-4 ${i < Math.floor(product.rating) ? 'fill-yellow-500 text-yellow-500' : 'text-gray-300 dark:text-gray-700'}`}
                  />
                ))}
              </div>
              <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">{product.rating} / 5.0</span>
              <span className="text-xs text-gray-400">({productReviews.length} custom ratings)</span>
            </div>

            {/* Pricing Panel */}
            <div className="flex items-baseline gap-3 py-1" id="product-page-pricing">
              <span className="text-3xl font-sans font-extrabold text-blue-600 dark:text-cyan-400">
                TND {product.price.toFixed(2)}
              </span>
              {product.oldPrice && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-400 line-through">
                    TND {product.oldPrice.toFixed(2)}
                  </span>
                  <span className="text-xs px-2 py-0.5 bg-red-500/10 text-red-500 rounded font-semibold">
                    Save TND {(product.oldPrice - product.price).toFixed(2)}
                  </span>
                </div>
              )}
            </div>

            {/* Brief Overview specifications badges */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3" id="brief-specs">
              <div className="p-3 bg-gray-50 dark:bg-[#0e1712] border border-gray-100 dark:border-gray-800 rounded-xl">
                <span className="text-[10px] text-gray-400 uppercase font-mono block">Warranty</span>
                <span className="text-xs font-semibold text-gray-800 dark:text-gray-200 mt-1 block">{product.warranty}</span>
              </div>
              <div className="p-3 bg-gray-50 dark:bg-[#0e1712] border border-gray-100 dark:border-gray-800 rounded-xl">
                <span className="text-[10px] text-gray-400 uppercase font-mono block">Delivery Estimate</span>
                <span className="text-xs font-semibold text-gray-800 dark:text-gray-200 mt-1 block">{product.deliveryEstimate}</span>
              </div>
              <div className="p-3 bg-gray-50 dark:bg-[#0e1712] border border-gray-100 dark:border-gray-800 rounded-xl">
                <span className="text-[10px] text-gray-400 uppercase font-mono block">SKU Code</span>
                <span className="text-xs font-semibold text-gray-800 dark:text-gray-200 mt-1 block font-mono">{product.sku}</span>
              </div>
            </div>

            {/* Quantity Selector and Adding Buttons */}
            {product.stock > 0 ? (
              <div className="flex flex-col sm:flex-row gap-4 pt-4 border-t border-gray-100 dark:border-gray-800/80" id="quantity-and-action-block">
                
                {/* Quantity adjustments */}
                <div className="flex items-center border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden bg-white dark:bg-[#0e1712] h-12 self-start">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="px-4 py-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-lg"
                  >
                    -
                  </button>
                  <span className="px-4 text-sm font-semibold font-mono text-gray-800 dark:text-gray-100 w-12 text-center">
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                    className="px-4 py-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-lg"
                  >
                    +
                  </button>
                </div>

                {/* Primary adding buttons */}
                <div className="flex-1 grid grid-cols-2 gap-3">
                  <button
                    onClick={() => onAddToCart(product, quantity)}
                    className="h-12 flex items-center justify-center gap-2 rounded-xl border border-blue-600 text-blue-600 dark:text-cyan-400 hover:bg-blue-50 dark:hover:bg-cyan-950/20 font-semibold text-sm transition-all cursor-pointer"
                  >
                    <ShoppingCart className="h-4 w-4" />
                    <span>Add to Cart</span>
                  </button>

                  <button
                    onClick={() => onBuyNow({ ...product, price: product.price })} // Pass customized quantity inside cart handlers
                    className="h-12 flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm shadow-lg shadow-blue-500/20 hover:shadow-xl transition-all cursor-pointer"
                  >
                    <Sparkles className="h-4 w-4 fill-white" />
                    <span>Buy Now</span>
                  </button>
                </div>

                <button
                  onClick={() => onToggleFavorite(product)}
                  className={`p-3 rounded-xl border h-12 flex items-center justify-center transition-all ${
                    isFavorite 
                      ? 'border-red-500 bg-red-50/20 text-red-500' 
                      : 'border-gray-200 dark:border-gray-800 text-gray-400 hover:text-red-500'
                  }`}
                  title="Toggle wishlist favorite"
                >
                  <Heart className={`h-5 w-5 ${isFavorite ? 'fill-red-500' : ''}`} />
                </button>

              </div>
            ) : (
              <div className="p-4 bg-red-500/10 text-red-500 border border-red-500/20 rounded-2xl font-semibold text-sm text-center">
                This high-performance accessory is currently out of stock. You can still ask questions below or consult compatibility logs.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs Layout: Description, Specifications, Reviews, Questions */}
      <div className="mt-12" id="product-tabs">
        <div className="border-b border-gray-200 dark:border-gray-800 flex overflow-x-auto gap-8">
          {[
            { id: 'desc', label: 'Description', count: null },
            { id: 'specs', label: 'Specifications', count: null },
            { id: 'reviews', label: 'Reviews', count: productReviews.length },
            { id: 'questions', label: 'Questions & QA', count: productQuestions.length }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-4 px-2 border-b-2 font-semibold text-sm transition-all tracking-tight whitespace-nowrap relative ${
                activeTab === tab.id
                  ? 'border-blue-600 text-blue-600 dark:border-cyan-400 dark:text-cyan-400'
                  : 'border-transparent text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
              }`}
            >
              {tab.label}
              {tab.count !== null && (
                <span className="ml-1.5 text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 font-mono">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Tab Contents */}
        <div className="py-6" id="tabs-content">
          
          {/* Description Tab */}
          {activeTab === 'desc' && (
            <div className="space-y-4 max-w-4xl" id="tab-desc-content">
              <h3 className="text-lg font-bold font-sans text-gray-900 dark:text-white">Product Overview</h3>
              <p className="text-gray-600 dark:text-gray-300 leading-relaxed leading-7 text-sm sm:text-base">
                {product.description}
              </p>
              <div className="p-4 bg-blue-500/5 border border-blue-500/10 rounded-2xl mt-4">
                <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest block font-bold mb-1">Compatibility Check Note</span>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  This tech accessory is validated by Benchmark-T quality standard. Built to offer max bandwidth and high response times for performance-intensive setups. Perfect matching for customized desktops.
                </p>
              </div>
            </div>
          )}

          {/* Specifications Tab */}
          {activeTab === 'specs' && (
            <div className="max-w-3xl" id="tab-specs-content">
              <h3 className="text-lg font-bold font-sans text-gray-900 dark:text-white mb-4">Technical Specifications</h3>
              <div className="border border-gray-100 dark:border-gray-800/80 rounded-2xl overflow-hidden bg-gray-50 dark:bg-[#0e1712]/40">
                <table className="w-full text-left border-collapse">
                  <tbody>
                    {Object.entries(product.specifications).map(([key, val], i) => (
                      <tr 
                        key={key} 
                        className={`border-b border-gray-100 dark:border-gray-800/60 last:border-0 ${
                          i % 2 === 0 ? 'bg-white dark:bg-gray-900/10' : 'bg-gray-50/50 dark:bg-gray-900/30'
                        }`}
                      >
                        <td className="px-6 py-4 text-sm font-semibold text-gray-500 dark:text-gray-400 font-mono w-1/3">
                          {key}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-800 dark:text-gray-100 font-sans">
                          {val}
                        </td>
                      </tr>
                    ))}
                    <tr className="border-b border-gray-100 dark:border-gray-800/60 last:border-0">
                      <td className="px-6 py-4 text-sm font-semibold text-gray-500 dark:text-gray-400 font-mono">Weight</td>
                      <td className="px-6 py-4 text-sm text-gray-800 dark:text-gray-100 font-sans">{product.weight}</td>
                    </tr>
                    <tr className="border-b border-gray-100 dark:border-gray-800/60 last:border-0">
                      <td className="px-6 py-4 text-sm font-semibold text-gray-500 dark:text-gray-400 font-mono">Barcode EAN</td>
                      <td className="px-6 py-4 text-sm text-gray-800 dark:text-gray-100 font-mono">{product.barcode}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Reviews Tab */}
          {activeTab === 'reviews' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start" id="tab-reviews-content">
              
              {/* Existing Reviews List */}
              <div className="lg:col-span-7 space-y-6">
                <h3 className="text-lg font-bold font-sans text-gray-900 dark:text-white">
                  Customer Testimonials ({productReviews.length})
                </h3>
                
                {productReviews.length === 0 ? (
                  <p className="text-gray-400 text-sm">No reviews posted yet for this hardware. Be the first to write one!</p>
                ) : (
                  <div className="space-y-4">
                    {productReviews.map((rev) => (
                      <div 
                        key={rev.id} 
                        className="p-5 border border-gray-100 dark:border-gray-800/80 rounded-2xl bg-white dark:bg-[#0e1712]"
                        id={`review-item-${rev.id}`}
                      >
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <span className="font-semibold text-sm text-gray-800 dark:text-gray-200 block">{rev.customerName}</span>
                            <span className="text-[10px] text-gray-400 font-mono">{rev.date}</span>
                          </div>
                          <div className="flex text-yellow-500 bg-yellow-500/5 px-2.5 py-1 rounded-lg border border-yellow-500/15 text-xs font-bold items-center gap-1">
                            <Star className="h-3.5 w-3.5 fill-yellow-500" />
                            <span>{rev.rating}.0</span>
                          </div>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed leading-6">{rev.text}</p>
                        
                        {rev.imageUrls && rev.imageUrls.length > 0 && (
                          <div className="flex gap-2 mt-4">
                            {rev.imageUrls.map((img, i) => (
                              <div key={i} className="w-16 h-16 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden bg-gray-50 dark:bg-gray-900">
                                <img src={img} alt="" className="w-full h-full object-cover" />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add Review Form */}
              <div className="lg:col-span-5 p-6 border border-gray-100 dark:border-gray-800/80 rounded-3xl bg-gray-50/50 dark:bg-[#0e1712]/30 backdrop-blur-sm">
                <h3 className="text-base font-bold font-sans text-gray-900 dark:text-[#F8FAFC] mb-4">Write a Custom Review</h3>
                
                {reviewSubmitSuccess ? (
                  <div className="p-4 bg-green-500/10 border border-green-500/20 text-green-500 rounded-2xl flex flex-col items-center text-center gap-2">
                    <CheckCircle className="h-10 w-10 text-green-500 animate-bounce" />
                    <span className="font-semibold text-sm">Review Submitted!</span>
                    <span className="text-xs text-gray-400">Thank you! Your feedback will help other PC builders on Benchmark-T.</span>
                  </div>
                ) : (
                  <form onSubmit={handleReviewSubmit} className="space-y-4">
                    
                    {/* Star dial */}
                    <div>
                      <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 block mb-1.5">Rating Rating</label>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setNewRating(i + 1)}
                            className="text-gray-300 hover:text-yellow-500 transition-colors cursor-pointer"
                          >
                            <Star className={`h-6 w-6 ${i < newRating ? 'fill-yellow-500 text-yellow-500' : 'text-gray-300 dark:text-gray-700'}`} />
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Review text */}
                    <div>
                      <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 block mb-1.5">Your Review Text</label>
                      <textarea
                        rows={4}
                        value={newReviewText}
                        onChange={(e) => setNewReviewText(e.target.value)}
                        placeholder="Write details about build quality, performance, noise levels, and packaging..."
                        className="w-full p-3 text-sm border border-gray-200 dark:border-gray-800 rounded-xl bg-white dark:bg-[#060b08] text-gray-900 dark:text-[#F8FAFC] outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      ></textarea>
                    </div>

                    {/* Image uploads (Simulated) */}
                    <div>
                      <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 block mb-1.5">Upload Images (Optional)</label>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            // Simulating image upload by adding random high-quality hardware pictures
                            const sampleReviewImages = [
                              'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=200&auto=format&fit=crop',
                              'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=200&auto=format&fit=crop',
                              'https://images.unsplash.com/photo-1562976540-1502c2145186?w=200&auto=format&fit=crop'
                            ];
                            const nextImg = sampleReviewImages[uploadedReviewImages.length % sampleReviewImages.length];
                            setUploadedReviewImages([...uploadedReviewImages, nextImg]);
                          }}
                          className="w-14 h-14 border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-xl hover:border-blue-500 hover:bg-blue-500/5 transition-all flex flex-col items-center justify-center text-gray-400 cursor-pointer"
                        >
                          <Upload className="h-4 w-4" />
                          <span className="text-[8px] font-mono mt-1">Add</span>
                        </button>
                        {uploadedReviewImages.map((img, i) => (
                          <div key={i} className="w-14 h-14 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden relative group">
                            <img src={img} alt="" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[9px] font-mono cursor-pointer" onClick={() => setUploadedReviewImages(uploadedReviewImages.filter((_, idx) => idx !== i))}>
                              Remove
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-all shadow-md shadow-blue-500/10 cursor-pointer"
                    >
                      Post Review
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* Questions Tab */}
          {activeTab === 'questions' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start" id="tab-questions-content">
              
              {/* Existing Q&As */}
              <div className="lg:col-span-7 space-y-6">
                <h3 className="text-lg font-bold font-sans text-gray-900 dark:text-white">
                  Frequently Answered Questions ({productQuestions.length})
                </h3>

                {productQuestions.length === 0 ? (
                  <p className="text-gray-400 text-sm">No questions have been asked about this item yet. Ask below for quick answers.</p>
                ) : (
                  <div className="space-y-4">
                    {productQuestions.map((q) => (
                      <div 
                        key={q.id} 
                        className="p-5 border border-gray-100 dark:border-gray-800/80 rounded-2xl bg-white dark:bg-[#0e1712] space-y-3"
                        id={`question-item-${q.id}`}
                      >
                        <div className="flex items-start gap-2.5 text-gray-900 dark:text-[#F8FAFC] font-sans font-bold text-sm">
                          <HelpCircle className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />
                          <span>Q: {q.question}</span>
                        </div>
                        
                        {q.answer ? (
                          <div className="flex items-start gap-2.5 text-gray-600 dark:text-gray-300 font-sans text-sm pl-4 border-l-2 border-green-500">
                            <CheckCircle className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
                            <div className="flex flex-col">
                              <span>A: {q.answer}</span>
                              <span className="text-[10px] text-gray-400 font-mono mt-1">Answered by Store Specialist</span>
                            </div>
                          </div>
                        ) : (
                          <div className="text-xs text-gray-400 pl-4 border-l-2 border-yellow-500 flex items-center gap-2">
                            <RefreshCw className="h-3.5 w-3.5 text-yellow-500 animate-spin" />
                            <span>Awaiting review from tech administrators. Expected response in 2 hours.</span>
                          </div>
                        )}
                        <div className="pt-2 text-[10px] text-gray-400 font-mono text-right">
                          Asked by {q.customerName} on {q.date}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Ask Question Form */}
              <div className="lg:col-span-5 p-6 border border-gray-100 dark:border-gray-800/80 rounded-3xl bg-gray-50/50 dark:bg-[#0e1712]/30 backdrop-blur-sm">
                <h3 className="text-base font-bold font-sans text-gray-900 dark:text-[#F8FAFC] mb-4">Ask a New Question</h3>

                {questionSubmitSuccess ? (
                  <div className="p-4 bg-green-500/10 border border-green-500/20 text-green-500 rounded-2xl flex flex-col items-center text-center gap-2">
                    <CheckCircle className="h-10 w-10 text-green-500" />
                    <span className="font-semibold text-sm">Question Submitted!</span>
                    <span className="text-xs text-gray-400">Your question is sent to technical specialists. Answers are published within hours.</span>
                  </div>
                ) : (
                  <form onSubmit={handleQuestionSubmit} className="space-y-4">
                    <div>
                      <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 block mb-1.5 font-sans">
                        Hardware Question
                      </label>
                      <textarea
                        rows={4}
                        value={newQuestionText}
                        onChange={(e) => setNewQuestionText(e.target.value)}
                        placeholder="Ask about dimensions, voltage, compatibility with specific models, pin layouts..."
                        className="w-full p-3 text-sm border border-gray-200 dark:border-gray-800 rounded-xl bg-white dark:bg-[#060b08] text-gray-900 dark:text-[#F8FAFC] outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      ></textarea>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-all shadow-md shadow-blue-500/10 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Submit Question</span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Accessories That Work With It */}
      {accessories.length > 0 && (
        <div className="mt-16 pt-8 border-t border-gray-100 dark:border-gray-800/60" id="accessories-bundles">
          <h2 className="text-xl font-bold font-sans tracking-tight text-gray-900 dark:text-[#F8FAFC] mb-6">
            🛠 Accessories That Work Perfectly With It
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" id="accessories-grid">
            {accessories.map((acc) => (
              <div 
                key={acc.id} 
                className="flex p-3 rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#0e1712] hover:shadow-lg transition-all"
                id={`acc-bundle-${acc.id}`}
              >
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-gray-50 dark:bg-gray-900 shrink-0">
                  <img src={acc.images[0]} alt={acc.name} className="w-full h-full object-cover" />
                </div>
                <div className="ml-4 flex flex-col justify-between text-left flex-1 min-w-0">
                  <div>
                    <h4 className="font-sans font-bold text-xs sm:text-sm text-gray-900 dark:text-white truncate">{acc.name}</h4>
                    <span className="text-[10px] text-blue-500 font-mono uppercase">{acc.brand}</span>
                  </div>
                  <div className="flex justify-between items-end">
                    <span className="text-xs font-bold text-gray-900 dark:text-gray-100 font-mono">TND {acc.price}</span>
                    <button
                      onClick={() => onAddToCart(acc, 1)}
                      className="text-[10px] font-semibold px-2.5 py-1 bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-cyan-400 border border-blue-200 dark:border-blue-900 rounded-lg hover:bg-blue-100 cursor-pointer"
                    >
                      Add companion
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Similar Products */}
      {similarProducts.length > 0 && (
        <div className="mt-16 pt-8 border-t border-gray-100 dark:border-gray-800/60" id="similar-products">
          <h2 className="text-xl font-bold font-sans tracking-tight text-gray-900 dark:text-[#F8FAFC] mb-6">
            🖥 Similar Products In Category
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" id="similar-grid">
            {similarProducts.map((p) => (
              <div 
                key={p.id} 
                className="flex p-3 rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-[#0e1712] hover:shadow-lg transition-all"
                id={`similar-item-${p.id}`}
              >
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-gray-50 dark:bg-gray-900 shrink-0">
                  <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                </div>
                <div className="ml-4 flex flex-col justify-between text-left flex-1 min-w-0">
                  <div>
                    <h4 className="font-sans font-bold text-xs sm:text-sm text-gray-900 dark:text-white truncate">{p.name}</h4>
                    <span className="text-[10px] text-[#84cc16] font-mono uppercase">{p.brand}</span>
                  </div>
                  <div className="flex justify-between items-end">
                    <span className="text-xs font-bold text-gray-900 dark:text-gray-100 font-mono">TND {p.price}</span>
                    <button
                      onClick={() => onAddToCart(p, 1)}
                      className="text-[10px] font-semibold px-2.5 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-500 cursor-pointer"
                    >
                      Add item
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
