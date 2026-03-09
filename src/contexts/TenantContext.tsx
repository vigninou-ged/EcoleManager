/**
 * Tenant Context - Protection et isolement multi-tenant strict
 * 
 * Garantit que l'interface utilisateur est totalement isolée par école
 * et empêche les fuites de données entre établissements.
 */

import { createContext, useContext, useEffect, ReactNode } from "react";
import { useSchool } from "@/contexts/SchoolContext";

interface TenantContextType {
  tenantId: string | null;
  isIsolationActive: boolean;
  withTenantProtection: <P extends {}>(Component: React.ComponentType<P>) => React.ComponentType<P>;
}

const TenantContext = createContext<TenantContextType | null>(null);

export function TenantProvider({ children }: { children: ReactNode }) {
  const { currentSchool } = useSchool();

  // Nettoyage du localStorage lors du changement d'école
  useEffect(() => {
    if (currentSchool) {
      // Nettoyer les données cachées de l'école précédente
      const keysToClean = [
        'student_data_cache',
        'teacher_data_cache', 
        'grades_cache',
        'temp_user_data'
      ];
      
      keysToClean.forEach(key => {
        if (localStorage.getItem(key)) {
          console.log(`🔒 Cleaning cached data: ${key}`);
          localStorage.removeItem(key);
        }
      });
    }
  }, [currentSchool?.id]);

  // HOC de protection tenant
  const withTenantProtection = <P extends {}>(Component: React.ComponentType<P>) => {
    return function ProtectedComponent(props: P) {
      if (!currentSchool) {
        return (
          <div className="flex items-center justify-center min-h-[400px] text-center">
            <div className="space-y-2">
              <p className="text-muted-foreground">Aucune école sélectionnée</p>
              <p className="text-sm text-muted-foreground">
                Veuillez sélectionner une école pour accéder aux données.
              </p>
            </div>
          </div>
        );
      }

      return <Component {...props} />;
    };
  };

  const contextValue: TenantContextType = {
    tenantId: currentSchool?.id || null,
    isIsolationActive: !!currentSchool,
    withTenantProtection
  };

  return (
    <TenantContext.Provider value={contextValue}>
      {children}
    </TenantContext.Provider>
  );
}

export function useTenant() {
  const context = useContext(TenantContext);
  if (!context) {
    throw new Error("useTenant must be used within TenantProvider");
  }
  return context;
}

// Hook de validation d'accès tenant
export function useTenantValidation() {
  const { currentSchool } = useSchool();
  
  const validateTenantAccess = (resourceTenantId: string): boolean => {
    if (!currentSchool) {
      console.warn("🔒 Tenant validation failed: No school selected");
      return false;
    }
    
    if (currentSchool.id !== resourceTenantId) {
      console.error(`🔒 Tenant isolation violation! Attempted access to resource from tenant ${resourceTenantId} while logged into tenant ${currentSchool.id}`);
      return false;
    }
    
    return true;
  };

  return { validateTenantAccess, currentTenantId: currentSchool?.id || null };
}