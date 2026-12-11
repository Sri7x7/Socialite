// Lazy Loading Image Component with placeholder and error handling
import React, { useState, useEffect, useRef } from 'react';
import { Image as ImageIcon } from 'lucide-react';

const LazyImage = ({
  src,
  alt = 'Image',
  className = '',
  placeholder = null,
  onLoad = () => {},
  onError = () => {},
}) => {
  const [imageSrc, setImageSrc] = useState(placeholder);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const imgRef = useRef();

  // Bug fix: when src prop changes, reset error state and go back to
  // placeholder so the intersection observer (or fallback) reloads the
  // new image.
  useEffect(() => {
    setImageSrc(placeholder);
    setHasError(false);
    setIsLoading(true);
  }, [src]); // eslint-disable-line react-hooks/exhaustive-deps
  // Note: `placeholder` is intentionally excluded — it is a stable prop
  // (usually null or a constant) and including it would cause infinite loops
  // when callers pass an inline expression.

  // Once imageSrc has been reset to placeholder, observe the element and
  // swap in the real src when it enters the viewport.
  useEffect(() => {
    let observer;

    if (imgRef.current && imageSrc === placeholder) {
      if ('IntersectionObserver' in window) {
        observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                setImageSrc(src);
                observer.unobserve(imgRef.current);
              }
            });
          },
          {
            rootMargin: '50px', // Start loading 50px before image is visible
          }
        );
        observer.observe(imgRef.current);
      } else {
        // Fallback for browsers without IntersectionObserver
        setImageSrc(src);
      }
    }

    return () => {
      if (observer && observer.disconnect) {
        observer.disconnect();
      }
    };
  }, [src, imageSrc, placeholder]);

  const handleLoad = () => {
    setIsLoading(false);
    onLoad();
  };

  const handleError = () => {
    setIsLoading(false);
    setHasError(true);
    onError();
  };

  if (hasError) {
    return (
      <div
        className={`${className} bg-gray-200 dark:bg-gray-700 flex items-center justify-center`}
      >
        <div className="text-center text-gray-400 dark:text-gray-500">
          <ImageIcon className="w-8 h-8 mx-auto mb-2" />
          <p className="text-xs">Image not available</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      {isLoading && (
        <div className="absolute inset-0 bg-gray-200 dark:bg-gray-700 animate-pulse flex items-center justify-center">
          <ImageIcon className="w-8 h-8 text-gray-400 dark:text-gray-500" />
        </div>
      )}
      <img
        ref={imgRef}
        src={imageSrc}
        alt={alt}
        className={`${className} ${isLoading ? 'opacity-0' : 'opacity-100'} transition-opacity duration-300`}
        onLoad={handleLoad}
        onError={handleError}
      />
    </div>
  );
};

export default LazyImage;
