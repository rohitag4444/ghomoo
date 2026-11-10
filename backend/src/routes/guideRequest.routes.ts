import { Router, type Response } from "express";
import requireAuth, { type AuthenticatedRequest } from "../middleware/auth";
import requireApprovedGuide, { type GuideRequest as AuthenticatedGuideRequest } from "../middleware/requireApprovedGuide";
import User from "../models/User";
import GuideRequestModel from "../models/GuideRequest";
import mongoose from "mongoose";

const router = Router();

// 1. Create a new guide request (Traveller)
router.post("/", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.uid) {
      res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
      return;
    }

    const user = await User.findOne({
      firebaseUid: req.uid,
      accountStatus: "active",
      isActive: true,
    });

    if (!user) {
      res.status(403).json({
        success: false,
        message: "Active user profile not found.",
      });
      return;
    }

    const {
      destination,
      preferredDate,
      duration,
      travellersCount,
      language,
      interests,
      budget,
      additionalRequirements,
    } = req.body || {};

    if (!destination || typeof destination !== "string" || destination.trim().length === 0) {
      res.status(400).json({
        success: false,
        message: "Destination is required.",
      });
      return;
    }

    if (!preferredDate) {
      res.status(400).json({
        success: false,
        message: "Preferred date is required.",
      });
      return;
    }

    const parsedDate = new Date(preferredDate);
    if (isNaN(parsedDate.getTime())) {
      res.status(400).json({
        success: false,
        message: "Preferred date must be a valid date.",
      });
      return;
    }

    if (!duration || typeof duration !== "string" || duration.trim().length === 0) {
      res.status(400).json({
        success: false,
        message: "Duration is required (e.g. 'Half day', 'Full day', '2 days').",
      });
      return;
    }

    const count = Number(travellersCount);
    if (isNaN(count) || count < 1 || count > 50) {
      res.status(400).json({
        success: false,
        message: "Number of travellers must be between 1 and 50.",
      });
      return;
    }

    if (!language || typeof language !== "string" || language.trim().length === 0) {
      res.status(400).json({
        success: false,
        message: "Language preference is required.",
      });
      return;
    }

    const parsedBudget = budget !== undefined && budget !== null && budget !== "" ? Number(budget) : null;
    if (parsedBudget !== null && (isNaN(parsedBudget) || parsedBudget < 0)) {
      res.status(400).json({
        success: false,
        message: "Budget must be a non-negative number.",
      });
      return;
    }

    const cleanedInterests = Array.isArray(interests)
      ? interests.map((i) => String(i).trim()).filter(Boolean)
      : [];

    const newRequest = await GuideRequestModel.create({
      travellerId: user._id,
      destination: destination.trim(),
      preferredDate: parsedDate,
      duration: duration.trim(),
      travellersCount: count,
      language: language.trim(),
      interests: cleanedInterests,
      budget: parsedBudget,
      additionalRequirements: typeof additionalRequirements === "string" ? additionalRequirements.trim() : "",
      status: "open",
    });

    res.status(201).json({
      success: true,
      message: "Guide request submitted successfully.",
      data: newRequest,
    });
  } catch (error) {
    console.error("Create guide request error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to create guide request.",
    });
  }
});

// 2. Get my submitted guide requests (Traveller)
router.get("/my", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.uid) {
      res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
      return;
    }

    const user = await User.findOne({
      firebaseUid: req.uid,
      accountStatus: "active",
      isActive: true,
    });

    if (!user) {
      res.status(403).json({
        success: false,
        message: "Active user profile not found.",
      });
      return;
    }

    const requests = await GuideRequestModel.find({
      travellerId: user._id,
    })
      .populate("acceptedGuideId", "name email profilePhotoUrl")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: requests,
    });
  } catch (error) {
    console.error("Get my guide requests error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to fetch guide requests.",
    });
  }
});

// 3. Cancel my guide request (Traveller)
router.patch("/:id/cancel", requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.uid) {
      res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });
      return;
    }

    const paramId = req.params.id;
    const id = Array.isArray(paramId) ? paramId[0] : paramId;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid guide request ID.",
      });
      return;
    }

    const user = await User.findOne({
      firebaseUid: req.uid,
      accountStatus: "active",
      isActive: true,
    });

    if (!user) {
      res.status(403).json({
        success: false,
        message: "Active user profile not found.",
      });
      return;
    }

    const guideRequest = await GuideRequestModel.findById(id);
    if (!guideRequest) {
      res.status(404).json({
        success: false,
        message: "Guide request not found.",
      });
      return;
    }

    // IDOR Check
    if (guideRequest.travellerId.toString() !== user._id.toString()) {
      res.status(403).json({
        success: false,
        message: "You are not authorized to cancel this request.",
      });
      return;
    }

    if (guideRequest.status !== "open") {
      res.status(400).json({
        success: false,
        message: `Cannot cancel a request that is already ${guideRequest.status}. Only open requests can be cancelled.`,
      });
      return;
    }

    guideRequest.status = "cancelled";
    await guideRequest.save();

    res.status(200).json({
      success: true,
      message: "Guide request cancelled successfully.",
      data: guideRequest,
    });
  } catch (error) {
    console.error("Cancel guide request error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to cancel guide request.",
    });
  }
});

// 4. Get all open guide requests (Approved Guide)
router.get("/open", requireAuth, requireApprovedGuide, async (req: AuthenticatedGuideRequest, res: Response): Promise<void> => {
  try {
    const guideUser = req.guideUser;
    if (!guideUser) {
      res.status(403).json({
        success: false,
        message: "Guide authorization required.",
      });
      return;
    }

    const openRequests = await GuideRequestModel.find({
      status: "open",
      declinedGuideIds: { $ne: guideUser._id },
    })
      .populate("travellerId", "name email profilePhotoUrl")
      .sort({ preferredDate: 1, createdAt: -1 });

    res.status(200).json({
      success: true,
      data: openRequests,
    });
  } catch (error) {
    console.error("Get open guide requests error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to fetch open guide requests.",
    });
  }
});

// 5. Respond to a guide request (Approved Guide - atomic match / decline)
router.patch("/:id/respond", requireAuth, requireApprovedGuide, async (req: AuthenticatedGuideRequest, res: Response): Promise<void> => {
  try {
    const guideUser = req.guideUser;
    if (!guideUser) {
      res.status(403).json({
        success: false,
        message: "Guide authorization required.",
      });
      return;
    }

    const paramId = req.params.id;
    const id = Array.isArray(paramId) ? paramId[0] : paramId;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid guide request ID.",
      });
      return;
    }

    const { decision } = req.body || {};
    if (!decision || (decision !== "accepted" && decision !== "declined")) {
      res.status(400).json({
        success: false,
        message: "Decision must be either 'accepted' or 'declined'.",
      });
      return;
    }

    if (decision === "declined") {
      const existing = await GuideRequestModel.findById(id);
      if (!existing) {
        res.status(404).json({
          success: false,
          message: "Guide request not found.",
        });
        return;
      }

      await GuideRequestModel.findByIdAndUpdate(id, {
        $addToSet: { declinedGuideIds: guideUser._id },
      });

      res.status(200).json({
        success: true,
        message: "Guide request declined.",
      });
      return;
    }

    // Atomic match: only update if status is still "open"
    const matchedRequest = await GuideRequestModel.findOneAndUpdate(
      {
        _id: id,
        status: "open",
      },
      {
        $set: {
          status: "accepted",
          acceptedGuideId: guideUser._id,
        },
      },
      {
        new: true,
      }
    ).populate("travellerId", "name email profilePhotoUrl");

    if (!matchedRequest) {
      // Check why it failed to match
      const checkRequest = await GuideRequestModel.findById(id);
      if (!checkRequest) {
        res.status(404).json({
          success: false,
          message: "Guide request not found.",
        });
        return;
      }

      if (checkRequest.status === "accepted") {
        res.status(409).json({
          success: false,
          message: "This request has already been accepted by another guide.",
        });
        return;
      }

      res.status(400).json({
        success: false,
        message: `This request is no longer available (current status: ${checkRequest.status}).`,
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "You have successfully accepted the guide request!",
      data: matchedRequest,
    });
  } catch (error) {
    console.error("Respond to guide request error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to process guide request response.",
    });
  }
});

export default router;
