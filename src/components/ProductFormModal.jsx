import { useState } from 'react'
import { uploadProductImage } from '../lib/storage'

const MAX_IMAGE_SIZE = 5 * 1024 * 1024

export default function ProductFormModal({ product, onClose, onSubmit }) {
  const isEdit = Boolean(product)
  const [form, setForm] = useState({
    name: product?.name ?? '',
    price: product?.price ?? '',
    stock: product?.stock ?? '',
    description: product?.description ?? '',
    image: product?.image ?? '',
  })
  const [imageFile, setImageFile] = useState(null)
  const [preview, setPreview] = useState(product?.image ?? '')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const setField = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }))

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('الملف المختار يجب أن يكون صورة')
      return
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setError('حجم الصورة كبير — الحد الأقصى 5 ميجابايت')
      return
    }
    setError('')
    setImageFile(file)
    setPreview(URL.createObjectURL(file))
    setForm((prev) => ({ ...prev, image: '' }))
  }

  const removeImage = () => {
    setImageFile(null)
    setPreview('')
    setForm((prev) => ({ ...prev, image: '' }))
  }

  const toNumberOrNull = (value) => {
    const trimmed = String(value).trim()
    if (trimmed === '') return null
    const n = Number(trimmed)
    return Number.isFinite(n) ? Math.trunc(n) : null
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const name = form.name.trim()
    if (!name) {
      setError('اسم المنتج مطلوب')
      return
    }

    let imageUrl = form.image.trim() || null
    if (imageFile) {
      try {
        imageUrl = await uploadProductImage(imageFile)
      } catch {
        setError('فشل رفع الصورة، حاول مرة أخرى')
        return
      }
    }

    const payload = {
      name,
      price: toNumberOrNull(form.price),
      stock: toNumberOrNull(form.stock),
      description: form.description.trim() || null,
      image: imageUrl,
    }

    setSubmitting(true)
    const saved = await onSubmit(payload)
    setSubmitting(false)
    if (saved) {
      onClose()
    } else {
      setError('فشل حفظ المنتج، حاول مرة أخرى')
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal modal-form"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="modal-header">
          <h2 className="modal-title">{isEdit ? 'تعديل منتج' : 'إضافة منتج جديد'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="إغلاق">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div className="alert alert-error" role="alert">
                {error}
              </div>
            )}

            <div className="form-grid">
              <label className="form-field">
                <span>اسم المنتج *</span>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={setField('name')}
                  placeholder="مثال: قميص قطني"
                />
              </label>

              <label className="form-field">
                <span>السعر</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  dir="ltr"
                  value={form.price}
                  onChange={setField('price')}
                  placeholder="0"
                />
              </label>

              <label className="form-field">
                <span>المخزون</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  dir="ltr"
                  value={form.stock}
                  onChange={setField('stock')}
                  placeholder="0"
                />
              </label>
            </div>

            <div className="form-field image-field">
              <span>صورة المنتج</span>
              <div className="image-upload">
                <label className="upload-box">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    hidden
                  />
                  {preview ? (
                    <img src={preview} alt="معاينة" className="upload-preview" />
                  ) : (
                    <span className="upload-hint">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <path d="m17 8-5-5-5 5" />
                        <path d="M12 3v12" />
                      </svg>
                      اضغط لرفع صورة من جهازك
                    </span>
                  )}
                </label>
                {preview && (
                  <button type="button" className="upload-remove" onClick={removeImage}>
                    إزالة الصورة
                  </button>
                )}
              </div>
              <input
                type="url"
                dir="ltr"
                className="image-url-input"
                value={form.image}
                onChange={(e) => {
                  setImageFile(null)
                  setPreview('')
                  setField('image')(e)
                }}
                placeholder="أو أدخل رابط صورة"
              />
            </div>

            <label className="form-field">
              <span>الوصف</span>
              <textarea
                rows="3"
                value={form.description}
                onChange={setField('description')}
                placeholder="وصف مختصر للمنتج..."
              />
            </label>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={submitting}>
              إلغاء
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? imageFile
                  ? 'جارٍ رفع الصورة...'
                  : 'جارٍ الحفظ...'
                : isEdit
                  ? 'حفظ التعديلات'
                  : 'إضافة المنتج'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
