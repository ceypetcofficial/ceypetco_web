import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import PublicSite from "../App.jsx";

const Login = lazy(() => import("../auth/pages/Login"));
const AdminLayout = lazy(() => import("../admin/layouts/AdminLayout"));
const Overview = lazy(() => import("../admin/pages/Dashboard/Overview"));
const Placeholder = lazy(() => import("../admin/pages/Placeholder/Placeholder"));
const NewsManagement = lazy(() => import("../admin/pages/News/NewsManagement"));
const NoticeManagement = lazy(() => import("../admin/pages/Notices/NoticeManagement"));
const TenderManagement = lazy(() => import("../admin/pages/Tenders/TenderManagement"));
const TenderDownloadManagement = lazy(() => import("../admin/pages/Tenders/TenderDownloadManagement"));
const ProjectManagement = lazy(() => import("../admin/pages/Projects/ProjectManagement"));
const SupplierResources = lazy(() => import("../admin/pages/SupplierResources/SupplierResources"));
const CareerManagement = lazy(() => import("../admin/pages/Careers/CareerManagement"));
const AnnualReportsManagement = lazy(() => import("../admin/pages/AnnualReports/AnnualReportsManagement"));
const BrochureManagement = lazy(() => import("../admin/pages/Brochures/BrochureManagement"));
const TeamMembersManagement = lazy(() => import("../admin/pages/TeamMembers/TeamMembersManagement"));
const ManagementContactsManagement = lazy(() => import("../admin/pages/ManagementContacts/ManagementContactsManagement"));
const FuelPriceManagement = lazy(() => import("../admin/pages/FuelPrices/FuelPriceManagement"));
const AviationPriceManagement = lazy(() => import("../admin/pages/AviationPrices/AviationPriceManagement"));
const HistoricalPriceManagement = lazy(() => import("../admin/pages/FuelPrices/HistoricalPriceManagement"));
const FuelStationManagement = lazy(() => import("../admin/pages/FuelStations/FuelStationManagement"));
const RegionalOfficeManagement = lazy(() => import("../admin/pages/RegionalOffices/RegionalOfficeManagement"));
const ContactMessages = lazy(() => import("../admin/pages/Messages/ContactMessages"));
const UserManagement = lazy(() => import("../admin/pages/Users/UserManagement"));
const HomeServiceManagement = lazy(() => import("../admin/pages/Home/HomeServiceManagement"));
const MobileAppManagement = lazy(() => import("../admin/pages/MobileApps/MobileAppManagement"));
const ServicesManagement = lazy(() => import("../admin/pages/Services/ServicesManagement"));
const DivisionManagement = lazy(() => import("../admin/pages/Services/DivisionManagement"));
const DivisionEditor = lazy(() => import("../admin/pages/Services/DivisionEditor"));
const PopupNoticeManagement = lazy(() => import("../admin/pages/Popups/PopupNoticeManagement"));
const HistoryManagement = lazy(() => import("../admin/pages/History/HistoryManagement"));
const RtiManagement = lazy(() => import("../admin/pages/Rti/RtiManagement"));
const PageManagement = lazy(() => import("../admin/pages/Pages/PageManagement"));
const ImageLibrary = lazy(() => import("../admin/pages/Media/ImageLibrary"));
const RecycleBin = lazy(() => import("../admin/pages/RecycleBin/RecycleBin"));
const PageRevisions = lazy(() => import("../admin/pages/Pages/PageRevisions"));
const PriceAudit = lazy(() => import("../admin/pages/FuelPrices/PriceAudit"));
const GalleryManagement = lazy(() => import("../admin/pages/Media/GalleryManagement"));
const ProductSpecificationManagement = lazy(() => import("../admin/pages/Products/ProductSpecificationManagement"));
const ActivityLog = lazy(() => import("../admin/pages/Activity/ActivityLog"));

const RouteFallback = () => (
  <div style={{ minHeight: "60vh", display: "grid", placeItems: "center", color: "#64748b", fontSize: "14px", fontWeight: 600 }}>
    Loading…
  </div>
);

const AppRoutes = () => {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Overview />} />
          <Route path="news" element={<NewsManagement />} />
          <Route path="notices" element={<NoticeManagement />} />
          <Route path="projects" element={<ProjectManagement />} />
          <Route path="tenders" element={<TenderManagement />} />
          <Route path="tender-downloads" element={<ProtectedRoute roles={["super_admin", "admin", "tender_user"]}><TenderDownloadManagement /></ProtectedRoute>} />
          <Route path="supplier-resources" element={<SupplierResources />} />
          <Route path="careers" element={<CareerManagement />} />
          <Route path="publications" element={<AnnualReportsManagement />} />
          <Route path="brochures" element={<BrochureManagement />} />
          <Route path="team-members" element={<TeamMembersManagement />} />
          <Route path="about" element={<ManagementContactsManagement />} />
          <Route path="history" element={<HistoryManagement />} />
          <Route path="right-to-information" element={<RtiManagement />} />
          <Route path="services-page" element={<ServicesManagement />} />
          <Route path="services-page/divisions" element={<DivisionManagement />} />
          <Route path="services-page/divisions/:slug" element={<DivisionEditor />} />
          <Route path="products-page" element={<ProductSpecificationManagement />} />
          <Route path="product-specification" element={<ProductSpecificationManagement />} />
          <Route path="fuel-prices" element={<ProtectedRoute roles={["super_admin", "admin", "marketing_user"]}><FuelPriceManagement /></ProtectedRoute>} />
          <Route path="aviation-prices" element={<ProtectedRoute roles={["super_admin", "admin"]}><AviationPriceManagement /></ProtectedRoute>} />
          <Route path="historical-prices" element={<ProtectedRoute roles={["super_admin", "admin", "marketing_user"]}><HistoricalPriceManagement /></ProtectedRoute>} />
          <Route path="price-audit" element={<ProtectedRoute roles={["super_admin", "admin"]}><PriceAudit /></ProtectedRoute>} />
          <Route path="fuel-stations" element={<FuelStationManagement />} />
          <Route path="regional-offices" element={<RegionalOfficeManagement />} />
          <Route path="messages" element={<ProtectedRoute roles={["super_admin", "admin"]}><ContactMessages /></ProtectedRoute>} />
          <Route path="media" element={<GalleryManagement />} />
          <Route path="image-library" element={<ImageLibrary />} />
          <Route path="users" element={<ProtectedRoute roles={["super_admin", "admin"]}><UserManagement /></ProtectedRoute>} />
          <Route path="activity" element={<ProtectedRoute roles={["super_admin", "admin"]}><ActivityLog /></ProtectedRoute>} />
          <Route path="recycle-bin" element={<ProtectedRoute roles={["super_admin", "admin"]}><RecycleBin /></ProtectedRoute>} />
          <Route path="page-revisions" element={<ProtectedRoute roles={["super_admin", "admin"]}><PageRevisions /></ProtectedRoute>} />
          <Route path="popup-notices" element={<PopupNoticeManagement />} />
          <Route path="settings" element={<Placeholder />} />
          <Route path="home" element={<HomeServiceManagement />} />
          <Route path="pages" element={<PageManagement />} />
          <Route path="mobile-apps" element={<MobileAppManagement />} />
        </Route>

        <Route path="*" element={<PublicSite />} />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;
