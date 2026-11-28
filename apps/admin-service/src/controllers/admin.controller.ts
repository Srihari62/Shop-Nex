import { Request, Response } from "express";
import prisma from "@packages/libs/prisma";

// --- USER CONTROLLERS ---
export const getAllUsers = async (req: Request, res: Response) => {
  try {
    const users = await prisma.users.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        avatar: true
      }
    });
    res.status(200).json({ success: true, users });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getUserById = async (req: Request, res: Response) => {
  try {
    const user = await prisma.users.findUnique({
      where: { id: req.params.id },
      include: {
        avatar: true,
        orders: {
          orderBy: { createdAt: "desc" },
          take: 5
        },
        shopReviews: true,
        followings: true
      }
    });
    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }
    
    // Fetch address separately since it's a separate model referencing userId
    const userAddress = await prisma.address.findFirst({
        where: { userId: user.id, isDefault: true }
    });

    res.status(200).json({ success: true, user: { ...user, address: userAddress } });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// --- PRODUCT CONTROLLERS ---
export const getAllProducts = async (req: Request, res: Response) => {
  try {
    const products = await prisma.products.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        shop: {
          select: { name: true, id: true, avatarUrl: true, avatar: true }
        },
        images: true
      }
    });
    res.status(200).json({ success: true, products });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getProductById = async (req: Request, res: Response) => {
  try {
    const product = await prisma.products.findUnique({
      where: { id: req.params.id },
      include: {
        shop: {
            include: { avatar: true }
        },
        images: true
      }
    });
    if (!product) {
      res.status(404).json({ message: "Product not found" });
      return;
    }
    res.status(200).json({ success: true, product });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// --- SELLER (SHOP) CONTROLLERS ---
export const getAllSellers = async (req: Request, res: Response) => {
  try {
    const shops = await prisma.shops.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        avatar: true,
        _count: {
          select: { products: true }
        }
      }
    });

    const sellerIds = Array.from(
      new Set(shops.map((shop) => shop.sellerId).filter(Boolean))
    );
    const sellerRecords = sellerIds.length
      ? await prisma.sellers.findMany({
          where: { id: { in: sellerIds } },
          select: { name: true, email: true, id: true }
        })
      : [];
    const sellerMap = new Map(sellerRecords.map((seller) => [seller.id, seller]));

    const sellers = shops.map((shop) => ({
      ...shop,
      sellers: sellerMap.get(shop.sellerId) ?? null
    }));

    res.status(200).json({ success: true, sellers });
  } catch (error: any) {
    console.error("getAllSellers error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getSellerById = async (req: Request, res: Response) => {
  try {
    const shop = await prisma.shops.findUnique({
      where: { id: req.params.id },
      include: {
        avatar: true,
        followers: true,
        reviews: true,
        products: {
          take: 10,
          orderBy: { createdAt: "desc" },
          include: { images: true }
        }
      }
    });
    if (!shop) {
      res.status(404).json({ message: "Seller/Shop not found" });
      return;
    }

    const owner = shop.sellerId
      ? await prisma.sellers.findUnique({
          where: { id: shop.sellerId }
        })
      : null;

    res.status(200).json({ success: true, seller: { ...shop, sellers: owner } });
  } catch (error: any) {
    console.error("getSellerById error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// --- MANAGEMENT CONTROLLERS ---
export const getAllAdmins = async (req: Request, res: Response) => {
  try {
    const admins = await prisma.users.findMany({
      where: {
        role: "admin"
      },
      orderBy: { createdAt: "desc" },
      include: {
        avatar: true
      }
    });
    res.status(200).json({ success: true, admins });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateUserRole = async (req: Request, res: Response) => {
  try {
    const { email, role } = req.body;

    if (!email || !role) {
      res.status(400).json({ success: false, message: "Email and Role are required" });
      return;
    }

    if (role !== "admin" && role !== "user") {
      res.status(400).json({ success: false, message: "Invalid role. Only 'admin' or 'user' are allowed." });
      return;
    }

    const user = await prisma.users.findUnique({
      where: { email }
    });

    if (!user) {
      res.status(404).json({ success: false, message: "User not found with this email" });
      return;
    }

    const updatedUser = await prisma.users.update({
      where: { email },
      data: { role },
      include: {
        avatar: true
      }
    });

    res.status(200).json({ 
      success: true, 
      message: `User role updated to ${role} successfully`,
      user: updatedUser 
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};

